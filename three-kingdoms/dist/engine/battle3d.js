/* Two formations on a shared 3D field. The simulation uses metres and seconds.
   The campaign determines casualties. This renderer never rolls combat dice. */
(function (W, T) {
  'use strict';
  const PI = Math.PI, {sin, cos, max, min, abs, sqrt} = Math;
  const sat = x => min(1, max(0,x));
  const mix = (a,b,t) => a + (b-a)*t;
  const ease = x => (x=sat(x), x*x*(3-2*x));
  const rand = i => ((Math.sin(123.432*i+144.32)*15432.22)%1+1)%1;
  const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const orderBias = {charge:1,flank:.5,hold:0,fire:.12};
  const lanes = [0,-1,1,-2,2,-3,3,-4,4,-5];
  const unitCount = n => min(50, max(10, Math.round(15*sqrt(n))));
  function formation(f, n, side) {
    const size = unitCount(n);
    const units = Array.from({length:size},(_,i)=>{
      const rank=Math.floor(i/10), lane=lanes[i%10], id=i+(side+1)*51;
      return {rank,lane,id,archer:i>=size-Math.round(size*.24),phase:rand(id)*PI*2,tall:.88+rand(id+8)*.205,
        face:Math.floor(rand(id+116)*5),frame:.86+rand(id+118)*.33, stance:rand(id+147)-.5,
        cape:rand(id+17), sword:rand(id+34)<.37, tower:rand(id+61)<.27,
        pace:.89+.22*rand(id+124), tunic:rand(id+62),
        x:-side*(3.3+rank*1.36+rand(id+12)*.59), z:lane*1.23+rand(id+13)*.44,
        yaw:side*PI/2, run:0, stride:rand(id+40)*2*PI, down:0, alive:true, attack:0, brace:0};
    });
    // A casualty thins several files, instead of erasing a whole flank at once.
    const priority = units.slice().sort((a,b)=>rand(a.id+72)-rand(b.id+72));
    priority.forEach((unit,i)=>unit.priority=i);
    return {f,n,size,side,units};
  }
  // Each rigid joint has a shared mesh. UV islands choose between lamellar
  // plates, hammered metal, cloth and the front of the embossed shield.
  const PLATE=0, METAL=1, CLOTH=2, TIGER=3, COAT=4;
  const black=0x282120, trim=0xc69960, iron=0x44474d, wood=0x74462d;
  // Only insignia, fletching and weapon steel use spot ink. Material tags
  // survive mesh batching, texture changes and all camera orientations.
  const pigment={shu:0x50dce6,wei:0xffc358,wu:0xf36043};
  const finish=new Map([[pigment.shu,1],[pigment.wei,2],[pigment.wu,3],
    [0xddefff,4],[0xf3fbff,4],[0xecfcff,4],[0x9cc2db,5],[0x9cbbce,5]]);
  function equipment(make,lite=false) {
    const positions=[], colours=[], normals=[], coords=[], tmp=vec(), indices=[],inks=[];
    function add(geo,slot,c,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
      geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
      const {position:p,normal:n,uv}=geo.attributes;
      const coat=slot===COAT;if(coat)slot=CLOTH;
      const col=new T.Color(c).convertSRGBToLinear();
      // The albedo scans are darker than white, so recover the dyed fabric's value.
      col.multiplyScalar(slot===PLATE?1.28:slot===TIGER?1.35:slot===CLOTH?2.45:2.9);
      const off=positions.length/3,ink=coat?-1:finish.get(c)||0;
      for(let i=0;i<p.count;i++){
        inks.push(ink);positions.push(p.getX(i),p.getY(i),p.getZ(i));
        tmp.fromBufferAttribute(n,i);normals.push(tmp.x,tmp.y,tmp.z);
        colours.push(col.r,col.g,col.b);
        coords.push((slot%2)*.5+.006+.488*uv.getX(i),(slot<2?.5:0)+.006+.488*uv.getY(i));
      }
      const ix=geo.index;
      for(let i=0;i<(ix?ix.count:p.count);i++)indices.push(off+(ix?ix.getX(i):i));
      geo.dispose();
    }
    // A sequence of elliptical cross-sections. Split the surface at
    // the shoulder seams so each half can use the full resolution.
    function shell(slot,c,rings,n=12,start=-PI,end=PI,x=0,y=0,z=0,rz=0,rx=0) {
      if(lite)n=Math.max(5,Math.round(n*.64));
      const geo=new T.BufferGeometry(),points=[],uv=[],idx=[];
      for(let i=0;i<rings.length;i++){
        const [h,w,d,shift=0]=rings[i];
        for(let j=0;j<=n;j++){
          const a=mix(start,end,j/n);
          points.push(sin(a)*w,h,cos(a)*d+shift);
          uv.push(j/n,i/(rings.length-1));
          if(i&&j){
            const b=i*(n+1)+j;
            idx.push(b-n-2,b-n-1,b-1,b-1,b-n-1,b);
          }
        }
      }
      geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
      add(geo,slot,c,x,y,z,rx,0,rz);
    }
    const box=(s,c,x,y,z,w,h,d,...r)=>add(new T.BoxGeometry(w,h,d),s,c,x,y,z,...r);
    const ball=(s,c,x,y,z,w,h,d,...r)=>{
      if(lite&&w<.026)return;
      const fine=w>=.045&&!lite;
      add(new T.SphereGeometry(1,fine?8:5,fine?5:3).scale(w,h,d),s,c,x,y,z,...r);
    };
    const tube=(s,c,x,y,z,a,b,h,n=10,...r)=>add(new T.CylinderGeometry(a,b,h,lite?Math.max(5,Math.ceil(.65*n)):n),s,c,x,y,z,...r);
    make({box,tube,ball,add,shell});
    const out=new T.BufferGeometry();
    for(const [name,array] of [['position',positions],['color',colours],['normal',normals],['uv',coords]])
      out.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv'?2:3));
    out.setAttribute('pigment',new T.Float32BufferAttribute(inks,1));
    out.setIndex(indices);return out;
  }
  // Each head is a profile, not a tint. The common origin is just below
  // the chin. The same heads stay with the same men when ranks close up.
  function recruit({ball,box,shell,tube,add},style,dye) {
    const skin=[0xe2ad87,0xe5b78e,0xc68e6c,0xd89c72,0xf2c89b][style];
    const hair=style===2?0x594943:0x211a1b;
    const cheek=[.099,.088,.113,.105,.094][style];
    const width=[.053,.042,.061,.063,.049][style];
    shell(CLOTH,skin,[[.004,width,.043,.052],[.046,.84*cheek,.084,.034],[.119,cheek,.103,.022],[.2,cheek,.099,.016],[.249,.056,.067,.011]],14);
    for(const a of [-1,1]){
      ball(CLOTH,skin,a*cheek,.105,-.002,.028,.041,.022);
      box(CLOTH,hair,a*.042,.148,.115,.071,.012,.012,0,a*.42,a*(.12+.055*style));
      box(CLOTH,0xffedd4,a*.041,.126,.116,.048,.014,.009,0,a*.39,a*.11);
      box(CLOTH,0x160f0e,a*.036,.128,.121,.016,.018,.008,0,a*.4);
    }
    add(new T.OctahedronGeometry(1).scale(.019,.044,.026),CLOTH,skin,0,.102,.123);
    box(CLOTH,0x553329,0,.056,.117,.056,.007,.009);
    if(style===0||style===2||style===3){
      const l=style===2?.138:style===3?.056:.023;
      shell(CLOTH,hair,[[-l,.011,.016,.119],[.008,.073,.065,.064],[.058,.087,.074,.036]],11);
      for(const a of [-1,1])box(CLOTH,hair,a*.034,.065,.125,.076,.016,.018,0,a*.25,-a*.34);
    }
    if(style===0||style===3){
      // A low iron cap and a broad, flared neck guard.
      if(style===0)shell(PLATE,0xadaca8,[[-.035,.157,.16,-.028],[.124,.13,.131],[.18,.112,.12]],15,.89,PI*2-.89);
      shell(METAL,style===0?0x676971:0xc2bdb0,[[.15,.129,.148],[.218,.119,.13],[.282,.075,.086],[.30,.004,.008]],14);
      shell(METAL,black,[[.15,.133,.157],[.176,.132,.155]],14);
      shell(METAL,trim,[[.173,.134,.158],[.181,.132,.155]],14);
      if(style===3){
        tube(METAL,trim,0,.308,0,.027,.044,.061);
        for(const a of [-1,0,1])ball(CLOTH,dye,a*.022,.384,-.06,.032,.094,.111,.62,a*.1);
      }else box(METAL,trim,0,.216,.133,.025,.127,.021,-.46);
    }else{
      shell(CLOTH,hair,[[-.008,.095,.122,-.034],[.12,.113,.13],[.207,.109,.119]],14,.91,2*PI-.91);
      ball(CLOTH,hair,0,.206,-.017,.116,.093,.139);
      if(style===2){
        // Woven broad-brimmed field hat, with an upturned rim.
        shell(CLOTH,0xb79970,[[.165,.246,.242],[.181,.242,.239],[.255,.114,.12],[.318,.027,.03],[.32,.001,.001]],18);
        shell(CLOTH,black,[[.158,.248,.245],[.175,.249,.244]],18);
        tube(CLOTH,dye,0,.258,0,.093,.125,.034,12);
      }else{
        const ribbon=style===1?dye:0xededda;
        shell(CLOTH,ribbon,[[.149,.119,.148],[.191,.126,.146],[.208,.112,.138]],14,-PI,PI,0,0,0,.045);
        ball(CLOTH,hair,0,.288,-.055,.06,.073,.064);
        tube(METAL,trim,0,.283,-.054,.062,.061,.021,9);
        for(const a of [-1,1]){
          ball(CLOTH,ribbon,a*.05,.148,-.235,.031,.019,.161,-.31,a*.28);
          if(style===4)ball(CLOTH,hair,a*.045,.064,-.133,.052,.199,.056,.38,a*.21);
        }
      }
    }
  }
  function coat({shell,box,ball,tube},dye,light){
    const cloth=light?0xd7cfbc:0x373138;
    shell(CLOTH,cloth,[[.524,.28,.242],[.621,.243,.205],[.911,.179,.145],[1.227,.22,.146],[1.361,.208,.122],[1.416,.098,.098]]);
    shell(CLOTH,dye,[[.53,.283,.244],[.578,.273,.235]]);
    if(!light)shell(PLATE,0xaea69a,[[.887,.189,.154],[1.26,.239,.165],[1.323,.219,.157]]);
    for(const a of [-1,1]){
      box(CLOTH,dye,a*.096,1.271,.135,.057,.328,.033,0,a*.35,-a*.63);
      box(CLOTH,0x492e21,a*.092,1.152,-.151,.042,.471,.029,0,0,-a*.54);
      shell(light?CLOTH:PLATE,light?cloth:0xc1b6a9,[[-.172,.126,.133],[.04,.105,.127],[.089,.054,.097],[.092,.006,.01]],10,-PI,PI,a*.223,1.293,0,a*.372);
      shell(CLOTH,dye,[[-.181,.127,.134],[-.146,.129,.136]],10,-PI,PI,a*.223,1.293,0,a*.372);
    }
    shell(CLOTH,dye,[[.895,.207,.177],[.996,.202,.166]]);
    tube(CLOTH,black,0,1.411,0,.086,.109,.148);
    shell(CLOTH,dye,[[1.326,.18,.142],[1.392,.191,.132],[1.437,.102,.105]]);
    ball(METAL,trim,0,.946,.17,.056,.043,.018);
    box(CLOTH,0x74442d,-.184,.859,-.124,.112,.161,.093,.1,0,-.19);
  }
  function sculpture(f,lite) {
    const joint=make=>equipment(make,lite);
    const dye={wei:0x202541,wu:0x733b28,shu:0x65898d}[f.id]||0x835c37;
    const silk={wei:0x384974,wu:0xce7740,shu:0x60cfce}[f.id]||0x966b41;
    const plate=f.id==='wei'?0x9999a0:0xe1d8ca,skin=0xc9906a;
    return {
      ...Object.fromEntries(Array.from({length:5},(_,s)=>['recruit'+s,joint(g=>recruit(g,s,dye))])),
      sign:joint(({add})=>{
        const outline=W.factionOutline[f.id]||W.factionOutline.free;
        const badge=new T.Shape(outline.map(([x,y])=>new T.Vector2(x*.013,-y*.013)));
        const mesh=new T.ExtrudeGeometry(badge,{depth:.025,bevelEnabled:false});
        add(mesh,CLOTH,pigment[f.id]||trim,0,0,-.016);
      }),
      padded:joint(g=>coat(g,dye,false)),
      linen:joint(g=>coat(g,dye,true)),
      longshield:joint(({box,ball})=>{
        box(CLOTH,0x473329,0,0,0,.464,.927,.065);
        box(CLOTH,dye,0,0,.038,.42,.862,.025);
        for(const a of [-1,1]){
          box(METAL,trim,a*.211,0,.06,.021,.91,.015);
          box(METAL,trim,0,a*.428,.06,.436,.024,.015);
          box(METAL,iron,0,a*.275,-.038,.468,.056,.014);
          box(CLOTH,0xded3b0,a*.076,.06,.064,.03,.221,.015,0,0,-a*.72);
        }
        ball(METAL,trim,0,0,.077,.083,.083,.035);
      }),
      dao:joint(({box,tube,add,ball})=>{
        tube(CLOTH,black,0,0,0,.023,.025,.282,8,PI/2);
        tube(METAL,trim,0,0,.114,.075,.064,.021,9,PI/2);
        ball(CLOTH,0xecbe93,0,0,0,.066,.067,.061);
        const edge=new T.Shape();
        edge.moveTo(.12,-.033);edge.lineTo(.84,-.03);edge.quadraticCurveTo(.96,-.02,1.115,.132);
        edge.quadraticCurveTo(.89,.06,.12,.044);edge.closePath();
        add(new T.ExtrudeGeometry(edge,{depth:.017,bevelEnabled:false,curveSegments:5}),METAL,0xddefff,-.012,0,0,0,-PI/2);
        box(METAL,0x9cbbce,0,.033,.518,.036,.024,.785,0,0,.16);
        tube(CLOTH,0xcd2117,0,-.072,-.212,.02,.035,.238,5,.94);
      }),
      torso:joint(({box,ball,shell,tube})=>{
        shell(CLOTH,dye,[[.59,.256,.224],[.68,.244,.206],[.91,.177,.14],[1.25,.22,.138],[1.38,.168,.117]]);
        for(const a of [0,PI]){
          shell(PLATE,plate,[[.68,.254,.223],[.94,.193,.162]],10,a-PI/2,a+PI/2);
          shell(PLATE,plate,[[.94,.187,.149],[1.07,.198,.16],[1.255,.239,.169],[1.365,.217,.149],[1.404,.118,.112]],10,a-PI/2,a+PI/2);
        }
        shell(CLOTH,0x4a2b1d,[[.928,.199,.164],[1.008,.197,.166]]);
        shell(CLOTH,silk,[[1.008,.195,.163],[1.042,.201,.168]]);
        box(METAL,trim,0,.965,.17,.105,.069,.019);
        box(CLOTH,black,0,.965,.181,.061,.039,.008);
        for(const a of [-1,1]){
          box(CLOTH,0x50301e,a*.134,1.23,.139,.034,.31,.021,.09,0,-a*.22);
          ball(METAL,trim,a*.148,1.303,.157,.021,.021,.01);
          // Overlapping shoulder guards, each with a fabric edge.
          shell(PLATE,plate,[[-.117,.13,.166],[-.03,.12,.164],[.052,.111,.145],[.098,.073,.108],[.105,.01,.02]],12,-PI,PI,a*.227,1.306,0,a*.33);
          shell(METAL,trim,[[-.12,.134,.17],[-.107,.133,.17]],12,-PI,PI,a*.227,1.306,0,a*.33);
          shell(CLOTH,dye,[[-.156,.126,.16],[-.121,.13,.164]],12,-PI,PI,a*.227,1.306,0,a*.33);
        }
        tube(CLOTH,black,0,1.416,0,.089,.104,.159);
        shell(CLOTH,silk,[[1.327,.21,.166],[1.377,.249,.164],[1.417,.157,.14],[1.456,.105,.11]]);
        shell(CLOTH,dye,[[1.373,.191,.153],[1.421,.183,.145],[1.465,.113,.11]],12,-PI,PI,0,0,0,.012);
      }),
      // A cloth panel flaring away from the back, folded along its length.
      mantle:joint(({add})=>{
        const g=new T.PlaneGeometry(.47,.72,lite?8:12,lite?3:6),p=g.attributes.position;
        for(let i=0;i<p.count;i++){
          const u=p.getX(i),v=.36-p.getY(i);
          p.setXYZ(i,-u*(.85+.45*v),-v+.019*sin(43*u)*v,-.049-v*.38-.027*cos(u*31)+.042*sin(u*59)*v);
        }
        g.computeVertexNormals();add(g,CLOTH,dye);
      }),
      head:joint(({ball,box,shell,tube})=>{
        // Jaw, cheekbones, brows and nose sit underneath the helmet rim.
        shell(CLOTH,skin,[[.012,.035,.035,.063],[.05,.076,.079,.038],[.122,.096,.102,.021],[.21,.09,.097,.02],[.24,.03,.055,.02]]);
        ball(CLOTH,0x38231b,0,.027,.064,.062,.044,.057);
        ball(CLOTH,0x34251c,0,.067,.112,.052,.011,.01);
        ball(CLOTH,skin,0,.112,.12,.018,.032,.019,-.21);
        for(const a of [-1,1]){
          ball(CLOTH,0x33261e,a*.04,.143,.114,.034,.009,.009,0,a*.45,a*.13);
          ball(CLOTH,0x160f0e,a*.041,.128,.114,.017,.0045,.009,0,a*.38);
        }
        if(f.warden)return;
        shell(PLATE,plate,[[.003,.133,.126,-.019],[.076,.121,.12,-.011],[.182,.116,.122]],15,.74,PI*2-.74);
        shell(METAL,trim,[[.004,.134,.127,-.019],[.012,.134,.127,-.019]],15,.74,PI*2-.74);
        shell(METAL,iron,[[.15,.124,.138],[.2,.116,.126],[.256,.092,.099],[.288,.055,.056],[.303,.006,.008]],16);
        shell(METAL,0x3e3630,[[.148,.127,.145,.004],[.164,.129,.151,.004],[.198,.119,.133]],16);
        shell(METAL,trim,[[.159,.129,.15,.006],[.168,.131,.152,.004]],16);
        for(let i=-3;i<4;i++)ball(METAL,trim,.121*sin(i*.5),.183,.143*cos(i*.5),.006,.006,.006);
        box(METAL,trim,0,.185,.146,.034,.04,.011,0,0,.785);
        tube(METAL,trim,0,.304,0,.024,.04,.046);
        ball(CLOTH,dye,0,.344,-.041,.033,.05,.105,.33);
        ball(CLOTH,dye,0,.305,-.143,.028,.04,.116,-.66);
      }),
      thigh:joint(({shell})=>shell(CLOTH,0x413839,[[-.365,.071,.079],[-.2,.093,.104],[0,.097,.109]],9)),
      boot:joint(({shell,ball})=>{
        shell(CLOTH,0x42332b,[[-.405,.056,.073],[-.275,.062,.069],[-.113,.084,.087],[.03,.076,.072]],10);
        shell(PLATE,plate,[[-.305,.066,.081],[-.124,.09,.093],[.007,.085,.081]],9,-2,2);
        ball(METAL,iron,0,-.019,.067,.068,.073,.037);
        for(const [y,r] of [[-.31,.072],[-.115,.093]])shell(CLOTH,wood,[[y,r,r+.005],[y+.023,r,r+.006]],10);
      }),
      foot:joint(({ball,shell})=>{
        ball(CLOTH,0x34271e,0,-.013,.057,.073,.064,.147,-.115);
        shell(CLOTH,0x211a17,[[-.073,.071,.14,.055],[-.05,.074,.147,.055]]);
      }),
      arm:joint(({shell})=>shell(CLOTH,dye,[[-.6,.068,.07],[-.37,.083,.079],[0,.08,.085],[.48,.103,.11]],9)),
      fore:joint(({tube,shell})=>{
        tube(CLOTH,0x573729,0,0,0,.048,.072,1.06);
        shell(PLATE,plate,[[-.4,.078,.078],[.38,.057,.057]],9);
        tube(CLOTH,wood,0,.34,0,.058,.061,.11);
        tube(METAL,trim,0,-.36,0,.079,.082,.05);
      }),
      spear:joint(({tube,ball,add})=>{
        tube(CLOTH,wood,0,0,.388,.016,.021,2.42,7,PI/2);
        // A diamond section gives the spear a bright ridge and a dark flank.
        if(f.warden){
          for(let i=0;i<10;i++){
            const t=i/10,x=.04*sin(t*4*PI),z=1.57+.61*t;
            const q=.04*sin((t+.1)*4*PI);
            add(new T.OctahedronGeometry(1).scale(.067-.039*t,.026,.091),METAL,i%3?0xf3fbff:0x9cc2db,
              (x+q)/2,0,z,0,Math.atan2(q-x,.061));
          }
        }else add(new T.OctahedronGeometry(1).scale(.075,.03,.288),METAL,0xf3fbff,0,0,1.782,0,0,.55);
        if(!f.warden)add(new T.OctahedronGeometry(1).scale(.027,.035,.282),METAL,0x9cc2db,0,0,1.782,0,0,.55);
        tube(METAL,iron,0,0,1.572,.051,.019,.063,5,PI/2);
        tube(METAL,trim,0,0,1.527,.026,.026,.047,7,PI/2);
        for(let j=-3;j<=3;j++){
          const cord=new T.CatmullRomCurve3([vec(0,0,1.512),vec(.018*j,-.043,1.427),
             vec(.031*j,-.064+.013*sin(j*5),1.31),vec(.028*j,-.138+.042*sin(j),1.22+.023*j)]);
          add(new T.TubeGeometry(cord,6,j%2?.009:.014,4,false),CLOTH,j%2?0xbbbab4:black);
        }
        tube(METAL,0xffcc65,0,0,1.493,.034,.033,.038,7,PI/2);
        ball(CLOTH,skin,0,0,0,.058,.061,.062);
        for(let j=-1;j<3;j++)ball(CLOTH,skin,-.026,-.013,j*.022-.009,.041,.035,.013);
      }),
      // A broad curved blade on a long shaft, for the generals who fight with one.
      glaive:joint(({tube,ball,add})=>{
        tube(CLOTH,wood,0,0,.3,.018,.023,2.3,7,PI/2);
        const edge=new T.Shape();edge.moveTo(-.03,0);edge.lineTo(.05,.02);edge.quadraticCurveTo(.2,.26,.13,.66);edge.quadraticCurveTo(.03,.42,-.02,.4);edge.lineTo(-.075,.47);edge.lineTo(-.05,.3);edge.closePath();
        const g=new T.ExtrudeGeometry(edge,{depth:.018,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:7});
        g.translate(0,0,-.009);g.rotateX(PI/2);g.rotateZ(-PI/2);add(g,METAL,0xf3fbff,0,0,1.44);
        tube(METAL,0xffcc65,0,0,1.42,.05,.034,.09,7,PI/2);
        tube(METAL,trim,0,0,-.86,.012,.034,.14,7,PI/2);
        for(let j=-2;j<=2;j++)add(new T.TubeGeometry(new T.CatmullRomCurve3([vec(0,0,1.36),vec(.02*j,-.06,1.27),vec(.03*j,-.15,1.15+.02*j)]),5,.013,4,false),CLOTH,j%2?dye:black);
        ball(CLOTH,skin,0,0,0,.058,.061,.062);
      }),
      shield:joint(({add,tube,ball})=>{
        tube(CLOTH,0x412818,0,0,0,.323,.314,.052,28,PI/2);
        const face=new T.CircleGeometry(.32,lite?18:32,0,2*PI);
        face.attributes.position.setZ(0,.084);face.computeVertexNormals();
        add(face,TIGER,0xfff3dc,0,0,.028);
        if(!lite)add(new T.TorusGeometry(.318,.011,4,24),METAL,trim,0,0,.025);
        if(!lite)add(new T.TorusGeometry(.31,.008,3,20),CLOTH,dye,0,0,-.024);
        tube(METAL,0x644320,0,0,-.061,.018,.018,.23,6);
        ball(CLOTH,skin,0,0,-.071,.058,.059,.051);
      })
    };
  }
  // A horse is posed in local metres, with the saddle at 1.5 m and +Z forward.
  // A separate skeleton keeps its hooves planted while the rider leans.
  function mountKit(f,white) {
    const hide=white?0xc6bebb:0x664e47,mane=white?0x675d5b:0x1b1817;
    const bridle=0x392218, brass=0xc6944d;
    return {
      mount:equipment(({ball,box,tube,shell})=>{
        for(const a of [-1,1]){
          // The blanket and leathers follow the ribs.
          box(CLOTH,f.color,.274*a,1.29,-.119,.046,.423,.846,0,0,a*.246);
          box(METAL,brass,.321*a,1.085,-.119,.024,.024,.858,0,0,a*.246);
          for(const end of [-1,1])box(CLOTH,bridle,.298*a,1.283,-.119+end*.411,.023,.439,.034,0,0,a*.246);
          for(let stud=0;stud<7;stud++)ball(METAL,brass,.333*a,1.129,stud*.116-.465,.012,.012,.012);
          box(CLOTH,bridle,.303*a,1.175,.206,.021,.526,.055,0,0,a*.084);
          ball(CLOTH,bridle,.264*a,1.151,.552,.027,.031,.358,-.25,a*-.34);
          ball(METAL,brass,.29*a,1.167,.511,.035,.042,.035);
          box(CLOTH,bridle,.344*a,1.003,.075,.025,.429,.038,.28,0,a*-.05);
          box(METAL,brass,.338*a,.775,.14,.155,.024,.086);
        }
        ball(CLOTH,bridle,0,1.515,-.107,.247,.099,.438);
        ball(CLOTH,0x785032,0,1.557,-.375,.256,.119,.103);
        ball(CLOTH,bridle,0,1.188,.167,.298,.368,.046);
        for(const a of [-1,1])ball(CLOTH,bridle,a*.242,1.362,.341,.033,.036,.257,.32);
        ball(CLOTH,bridle,0,1.096,.812,.089,.101,.058);
        ball(METAL,brass,0,1.096,.853,.055,.071,.038);
      }),
      neck:equipment(({shell,ball})=>{
        // An arched crest above the withers and a hollow just below the jaw.
        shell(COAT,hide,[[1.18,.135,.206,.59],[1.36,.173,.288,.608],
          [1.51,.162,.259,.679],[1.662,.137,.213,.752],[1.812,.113,.172,.814],
          [1.94,.095,.154,.887],[2.006,.087,.129,.948],[2.052,.053,.07,.992]],18);
        shell(COAT,mane,[[1.424,.055,.09,.36],[1.60,.07,.112,.479],[1.77,.062,.105,.608],
          [1.93,.059,.093,.734],[2.017,.055,.079,.847],[2.073,.049,.065,.968]]);
        for(let j=0;j<15;j++){
          const d=j/14,v=.139+.087*Math.sin(PI*d)+.066*rand(23+j);
          const y=2.063-.505*d,z=.957-.59*d-.031*sin(PI*d);
          shell(COAT,j%4?mane:hide,[[-v,.001,.002,-.14*v],[-v*.61,.024,.016,-.14*v],
             [-.05,.041,.023],[0,.03,.022]],7,-PI,PI,(j%2?1:-1)*(.02+.046*d),y,z,.24*sin(j*2),1.24-.26*d+.26*sin(3*j));
        }
      }),
      muzzle:equipment(({ball,tube,shell,box})=>{
        // Sections follow the poll, the flat bridge of the nose and both lips.
        const leather=0x251e1c,soft=white?0x807777:0x382c2a;
        shell(COAT,hide,[[-.346,.078,.077,.333],[-.303,.091,.107,.304],
          [-.238,.093,.121,.247],[-.173,.104,.133,.192],[-.131,.121,.172,.129],
          [-.079,.139,.212,.061],[.018,.145,.208,.023],[.081,.134,.182,.007],
          [.146,.107,.138,-.005],[.183,.067,.082,-.034],[.195,.005,.005,-.045]],20);
        shell(COAT,soft,[[-.408,.018,.025,.36],[-.392,.069,.081,.357],[-.367,.085,.103,.355],
          [-.327,.101,.116,.342],[-.287,.092,.105,.313],[-.273,.079,.085,.293]],16);
        shell(COAT,mane,[[.05,.005,.009,.207],[.107,.048,.046,.155],[.183,.072,.073,.044],[.2,.04,.072,-.032]],10);
        for(const a of [-1,1]){
          shell(COAT,hide,[[-.048,.031,.052],[.022,.043,.051],[.103,.036,.048,.018],
            [.166,.019,.029,.037],[.204,.001,.002,.063]],10,-PI,PI,a*.071,.135,-.055,-a*.244);
          ball(COAT,mane,a*.094,.229,.013,.025,.084,.017,.22,0,-a*.24);
          ball(COAT,hide,a*.101,-.024,-.011,.053,.11,.135,.17);
          ball(CLOTH,leather,a*.126,.031,.126,.027,.017,.044,.27);
          ball(METAL,0x160f10,a*.136,.031,.13,.024,.019,.022);
          ball(CLOTH,0xffffff,a*.158,.037,.138,.004,.005,.007);
          ball(COAT,hide,a*.127,.06,.114,.022,.016,.063,.34);
          ball(CLOTH,black,a*.082,-.311,.396,.022,.018,.039,.68,a*.28);
          ball(CLOTH,black,a*.05,-.372,.38,.036,.005,.088,.22);
          box(CLOTH,leather,a*.145,.037,-.045,.02,.028,.31,.96,a*.05);
          box(CLOTH,leather,a*.125,-.131,.188,.018,.023,.397,.808,a*.148);
          ball(METAL,brass,a*.159,-.052,.059,.014,.024,.021);
          ball(METAL,brass,a*.103,-.287,.319,.022,.034,.033);
          ball(CLOTH,leather,a*.118,.086,.094,.022,.017,.111,.19,a*-.46);
        }
        shell(CLOTH,leather,[[-.262,.109,.137,.268],[-.235,.112,.141,.247]],18);
        shell(CLOTH,leather,[[.088,.14,.186,.009],[.109,.138,.178,.006]],18);
        ball(METAL,brass,0,.102,.191,.039,.044,.015,-.39);
      }),
      // The dock moves with the pelvis. The tapered locks trail it with a delay.
      tail:equipment(({shell,ball})=>{
        ball(COAT,mane,0,-.046,0,.079,.109,.083);
        shell(COAT,mane,[[-.42,.081,.084,.041],[-.29,.09,.087,.01],[-.17,.084,.08],[-.02,.073,.078]]);
      }),
      locks:equipment(({shell})=>{
        shell(COAT,mane,[[-.718,.005,.006,.01],[-.55,.051,.069,-.033],[-.33,.083,.092,-.033],[-.13,.098,.097],[-.011,.093,.084],[.074,.082,.082]]);
        for(let j=0;j<9;j++){
          const a=(j-4)/4,d=.78-.14*abs(a)+.083*sin(j*4);
          shell(COAT,mane,[[-d,.001,.002,.016*cos(j*4)],[-.63*d,.028,.054,-.073+.079*sin(j*2)],[-.25*d,.049,.061,-.029],[.052,.027,.037]],7,-PI,PI,.041*a,0,0,.136*a,.102*cos(j));
        }
      }),
      hoof:equipment(({shell,ball})=>{

        shell(CLOTH,0x423934,[[-.055,.063,.084,.03],[.012,.058,.068,.01],[.032,.052,.058]]);
        shell(CLOTH,black,[[-.055,.064,.085,.03],[-.037,.064,.081,.026]]);
        ball(CLOTH,black,0,-.051,.03,.063,.006,.083);
      }),
      plume:equipment(({ball,tube})=>{
        tube(METAL,brass,0,.307,0,.033,.056,.063);
        for(let i=0;i<5;i++){
          ball(CLOTH,white?0xfdf6ea:0xd32a19,.014*i-.028,.426,-.108,.022,.074,.193,.45-.035*i);
          ball(CLOTH,white?0xfdf6ea:0xd32a19,.022*i-.04,.369,-.285,.021,.057,.23,-.74+i*.11);
        }
      }),
      scarf:equipment(({shell,ball})=>{
        const c=white?0xa59e95:0x352c27;
        shell(CLOTH,c,[[-.05,.18,.173],[.016,.237,.192],[.086,.135,.145]],14);
        for(const a of [-1,1])ball(CLOTH,c,a*.091,.01,-.39,.073,.041,.356,.09,a*.111);
      }),
      rein:equipment(({tube})=>tube(CLOTH,bridle,0,0,0,.009,.01,1,6)),
      quiver:equipment(({tube,box})=>{
        tube(CLOTH,0x542719,0,0,0,.123,.081,.615,9);
        for(const end of [-1,1])tube(METAL,trim,0,end*.281,0,.123,.116,.031,9);
        for(let i=-1;i<=1;i++){
          const x=i*.056,h=.64+cos(i*3)*.047;
          tube(CLOTH,0xd6af78,x,.453,0,.009,.009,h-.24,4,0,0,-.054*i);
          box(CLOTH,pigment[f.id]||trim,1.34*x,h+.04,0,.048,.132,.015,0,0,-.054*i);
          box(CLOTH,0xffe4b6,1.34*x,h+.105,0,.048,.026,.018,0,0,-.054*i);
        }
      }),
      bow:equipment(({add,tube})=>{
        const pts=[];
        for(let j=-6;j<=6;j++)pts.push(vec(0,j*.094,.065-.254*(j/6)**2));
        add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.023,5,false),CLOTH,0xb27334);
        tube(CLOTH,0xc5a67d,0,0,-.19,.006,.006,1.13,4);
      })
    };
  }
  // The two generals have their own rig. The cloak and horsehair crest bend
  // along their length, with a lagging wave at the free end of the fabric.
  function generalKit(field,army,i){
    const steel=i?0xa3a7aa:0xd4d6d7,edge=0xbcc1c1,cloth=i?0x282930:0xecebe9;
    function joint(build,n=1){
      const g=equipment(build);
      const o=batch(field.scene,g,field.lit,n);
      for(let j=0;j<n;j++)o.setColorAt(j,new T.Color(0xffffff));
      o.castShadow=true;o.receiveShadow=true;field.instances.push(o);return o;
    }
    const warden=army.f.warden;
    const regalia=joint(({shell,ball,tube,add})=>{
      if(warden){
        ball(CLOTH,black,0,.23,-.016,.142,.123,.134);
        ball(CLOTH,black,0,.368,-.035,.094,.078,.106);
        tube(METAL,steel,0,.315,-.025,.086,.089,.024,12);
        for(let k=-5;k<=5;k++){
          const a=k/5;
          ball(CLOTH,black,a*.077,-.038+.037*a*a,.105,.034,.138-.059*a*a,.041,-.19,0,a*.22);
          ball(CLOTH,0x141517,a*.104,.099,-.035,.031,.17,.103,.45,0,.13*a);
        }
        return;
      }
      // Riveted neck lames, raised brow and swept wings.
      for(let j=0;j<4;j++){
        const h=.115-j*.046,r=.133+j*.009;
        shell(PLATE,steel,[[h-.047,r+.01,r+.004,-.016],[h+.014,r-.002,r-.003,-.017]],22,.82,5.46);
        shell(METAL,black,[[h-.05,r+.011,r+.006,-.016],[h-.042,r+.012,r+.007,-.016]],22,.82,5.46);
      }
      for(const a of [-1,1]){
        for(let j=0;j<4;j++){
          const s=new T.Shape();s.moveTo(-.014,.01);s.quadraticCurveTo(.025,.11,.107,.146-.014*j);
          s.quadraticCurveTo(.057,.01,0,-.034);s.closePath();
          add(new T.ExtrudeGeometry(s,{depth:.009,bevelEnabled:false,curveSegments:6}),METAL,j%2?steel:edge,a*.119,.189-j*.021,-.018-j*.014,.03,a*1.19,-a*.19);
        }

        for(let j=0;j<3;j++){
          const path=new T.CatmullRomCurve3([vec(a*.084,.141,.084),vec(a*(.083+.009*j),.003,.097-j*.035),vec(a*.106,-.115-j*.022,.05-j*.057)]);
          add(new T.TubeGeometry(path,8,.008,5,false),CLOTH,black);
        }
      }
      for(let j=-4;j<=4;j++){
        const a=j*PI/5;
        add(new T.TubeGeometry(new T.CatmullRomCurve3([vec(.129*sin(a),.18,.146*cos(a)),vec(.088*sin(a),.265,.099*cos(a)),vec(0,.31,0)]),7,.005,4,false),METAL,steel);
      }
      tube(METAL,iron,0,.32,0,.041,.05,.063,14);
      tube(METAL,edge,0,.347,0,.043,.047,.009,14);
    });
    const shoulders=joint(({shell,ball,add})=>{
      for(let j=0;j<5;j++){
        const w=.12+.01*j,h=.032-j*.045;
        shell(PLATE,steel,[[h-.038,w,w+.026],[h+.035,w-.012,w+.019]],16);
        shell(METAL,j%2?iron:edge,[[h-.039,w+.002,w+.027],[h-.03,w+.002,w+.027]],16);
        for(let k=0;k<6;k++)ball(METAL,edge,w*sin(k),h-.017,(w+.026)*cos(k),.006,.006,.006);
      }
      shell(METAL,steel,[[.051,.123,.143],[.105,.081,.113],[.12,.016,.04]],16);
      for(let j=0;j<3;j++){
        const s=new T.Shape();s.moveTo(.019,.035);s.lineTo(.186,.079);s.lineTo(.137,-.024);s.lineTo(.042,-.079);s.closePath();
        add(new T.ExtrudeGeometry(s,{depth:.016,bevelEnabled:false}),METAL,j%2?iron:steel,0,.023-j*.056,-.103,0,.39,-j*.07);
      }
    },2);
    shoulders.material=field.lit.clone();shoulders.material.onBeforeCompile=field.lit.onBeforeCompile;shoulders.material.side=T.DoubleSide;
    const glove=joint(({ball,tube})=>{
      ball(CLOTH,black,0,0,0,.069,.065,.081);
      for(let j=-2;j<2;j++)ball(CLOTH,0x443e38,-.032,-.009,.031*j+.015,.047,.049,.018);
      tube(METAL,edge,0,-.045,0,.062,.058,.011,10);
    },2);
    const cols=36,rows=27, verts=(cols+1)*(rows+1);
    const cape=joint(({add})=>add(new T.PlaneGeometry(1,1,cols,rows),CLOTH,cloth));
    const hairs=joint(({add})=>{
      for(let j=0;j<22;j++)add(new T.PlaneGeometry(1,1,2,12),CLOTH,i||warden?0x272932:(j%3?0xf0f0ed:0x95959a));
    });
    const dye=cape.geometry.attributes.color;
    if(!i&&!warden)cape.geometry.attributes.pigment.array.fill(-2);
    for(let k=0;k<verts;k++){
      const j=k%(cols+1),r=Math.floor(k/(cols+1));
      const trim=j===1||j===cols-1||r===rows-1||(r===rows-4&&j%5<2);
      const seam=r===rows-4||j===2||j===cols-2;
      const c=trim?(i||warden?.92:.054):seam?(i||warden?.26:.77):i||warden?.047+.062*(.5+.5*cos(j*1.12)):.77+.19*cos(.91*j+.2*r);
      dye.setXYZ(k,c,c,c*1.02);
    }
    // Render both sides of the cloth without duplicating every triangle.
    const fabric=field.lit.clone();fabric.onBeforeCompile=field.lit.onBeforeCompile;fabric.side=T.DoubleSide;
    cape.material=hairs.material=fabric;
    const update=o=>{o.geometry.attributes.position.needsUpdate=true;o.geometry.computeVertexNormals();};
    function drape(body,helmet,t,speed,turn,ride,thrust){
      const pos=cape.geometry.attributes.position,flare=speed*.39+thrust*.17;
      for(let k=0;k<verts;k++){
        const u=k%(cols+1)/cols*2-1,v=Math.floor(k/(cols+1))/rows;
        const phase=4.7*t-7*v+.8*u,fold=sin(16*u+v*2+sin(phase)*.64);
        const width=.252+.179*Math.sin(1.95*v)+.156*v*speed;
        const wind=(.18+.135*sin(t*3.11-v*4)+.34*turn+.23*speed)*v*v;
        const fall=(ride?.84:.94)-flare+.064*u+.036*fold;
        pos.setXYZ(k,u*width+wind,1.39-v*fall+v*v*(.083*sin(phase)+.04*fold)-.048*u*u-.076*v*v*Math.pow(.5+.5*sin(u*23.4+.7),3),
          -.17-(ride?.93:.51)*v-.22*Math.sin(PI*v)-flare*v+.062*u*u+.044*fold+.046*sin(phase)*v);
      }
      update(cape);put(cape,body,0,0,0);
      const center=8*(cols+1)+18;
      put(army.mesh.sign,body,pos.getX(center),pos.getY(center),pos.getZ(center)-.047,ride?1.04:.76,0,.06,1,1,1);
      const hair=hairs.geometry.attributes.position;
      for(let k=0;k<hair.count;k++){
        const j=Math.floor(k/39),u=k%3-1,v=Math.floor(k%39/3)/12;
        const h=v*(warden?.48+.26*rand(j+2):.63+.44*rand(j+2)),a=sin(5*t-6*h+.25*j);
        hair.setXYZ(k,u*(1-v*.95)*(j<14?.033:.012)+(.016+j*.002)*sin(j*7)+h*(turn*.38+.17*a+.13*sin(j)+.19+(j>=14?.067:.0)),
          .346+.162*sin(h*5.1)-h*(.36-.25*speed)+h*(.09*a+.13*sin(j*32))+.04*u*Math.cos(j)*(1-v),
          -.014-h*(1+speed*.2)+.019*u);
      }
      update(hairs);put(hairs,helmet,0,0,0);
    }
    return {regalia,shoulders,glove,drape};
  }
  // Each technique drives the torso, wrists, and the tip of the same 3-D spear.
  // The leap follows the existing duel clock. Both views use one pose, and
  // only the rider leaves the saddle. The point still lands at the same time.
  function vault(u,reduced){
    if(!u||reduced)return null;
    const dive=u.wind>0&&u.style==='lance'&&u.wind<.69;
    if(!dive&&!(u.motion&&u.special))return null;
    const t=sat(1-(dive?u.wind/.69:u.motion/.58));
    const high=sin(PI*t)**1.13;
    // The returning somersault starts after spear contact.
    const turn=ease((t-.36)/.52);
    const flip=!dive&&(u.special==='break'||!u.mounted);
    const spin=!dive&&u.special==='sweep';
    return {dive,t,high,y:high*(dive?1.14:flip?1.63:spin?1.18:1.31),
      rx:flip?-2*PI*turn:dive?high*(t-.32)*.68:0,
      ry:spin?2*PI*turn:0,rz:spin?-.45*high:.15*high};
  }
  function choreography(u){
    const kind=u.special,progress=u.motion?1-u.motion/.58:1;
    const arc=sin(PI*progress),turn=ease((progress-.07)/.48);
    const breaker=kind==='break'?arc:0;
    const rise=kind==='rise'?arc:-.82*breaker,sweep=kind==='sweep'?arc:-.74*breaker,tiger=kind==='tiger'?arc:.53*breaker;
    const wind=u.locked?.23:u.wind?ease(((u.duration||1.1)-u.wind)/.29)*ease(u.wind/.2):0;
    const recoil=sin(PI*(u.bounce||0)/.31);
    const lift=u.style==='lance'?-.76*wind:u.style==='delay'?sin(PI*sat((u.wind-.53)/.9))*wind:0;
    return {rise,sweep,tiger,turn,wind,recoil,lift,arc};
  }
  function trail(field,u,mesh,t,tipAt=2.04){
    if(field.reduced)return;
    const geometry=u.ribbon||(u.ribbon=(()=>{
      const n=u.tool?30:11,g=new T.BufferGeometry(),xyz=new Float32Array(n*6),colors=[],idx=[];
      for(let k=0;k<n;k++){
        if(k){const i=k*2;idx.push(i-2,i-1,i,i,i-1,i+1);}
        // On foot the blade leaves a stroke of black ink. In the saddle it leaves a glint.
        for(const a of [0,1])colors.push(...(u.tool?[.03,.03,.04,(a?.88:.04)*((n-1-k)/(n-1))**.7]:[.94,.98,1,(a?.79:.015)*((n-1-k)/(n-1))**1.1]));
      }
      g.setAttribute('position',new T.BufferAttribute(xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(idx);
      const line=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
      line.frustumCulled=false;line.renderOrder=4;field.scene.add(line);
      (field.trails??=[]).push(line);u.points=[];return g;
    })());
    const m=new T.Matrix4();mesh.getMatrixAt(mesh.count-1,m);
    const tip=vec(0,0,tipAt).applyMatrix4(m),base=vec(0,0,u.motion?1.29:u.slash?tipAt*(u.slash>1?.45:.62):1.77).applyMatrix4(m);
    const path=u.points;
    if(u.motion||u.cut||u.follow||u.slash||u.wind&&u.wind<=(u.style==='lance'?.69:.29)){
      if(!path.length||t>path[0].t){
        // A blade crosses its whole arc in two or three frames. Fill the curve between them, turning about the shoulder.
        const last=path[0];
        if(u.tool&&last&&t-last.t<.09){
          const c=vec(u.x,1.25+(u.y||0),u.z),bend=(p,q,k)=>{const a=p.clone().sub(c),b=q.clone().sub(c),r=mix(a.length(),b.length(),k);return a.lerp(b,k).setLength(r).add(c);};
          for(let k=1;k<6;k++)path.unshift({tip:bend(last.tip,tip,k/6),base:bend(last.base,base,k/6),t:mix(last.t,t,k/6)});
        }
        path.unshift({tip,base,t});
      }
    }
    while(path.length&&(path.length>(u.tool?30:11)||t-path[path.length-1].t>(u.motion?.18:u.tool?.17:.082)))path.pop();
    const pos=geometry.attributes.position;
    for(let i=0;i<path.length;i++){
      const {tip,base}=path[i];pos.setXYZ(i*2,base.x,base.y,base.z);pos.setXYZ(i*2+1,tip.x,tip.y,tip.z);
    }
    pos.needsUpdate=true;geometry.setDrawRange(0,max(0,path.length-1)*6);
  }
  function general(field,army,u,i,base,t,beat,run,press,rear,pitch,bob,flight){
    const kit=army.general||(army.general=generalKit(field,army,i)),m=army.mesh;
    const aerial=vault(u,field.reduced),air=aerial?.high||0,saddle=base;
    if(aerial){
      const pivot=vec(0,u.mounted?1.71:.97,-.04);
      const arc=new T.Matrix4().makeRotationFromEuler(new T.Euler(aerial.rx,aerial.ry,aerial.rz,'YXZ'));
      arc.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(arc)).add(vec(.18*air,aerial.y,.19*air)));
      base=base.clone().multiply(arc);
    }
    if(u.flip){                                   // a roll along the ground, or a turn in the air
      const pivot=vec(0,.62,0),turn=new T.Matrix4().makeRotationX(u.flip);
      turn.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(turn)).add(vec(0,(u.y?0:-.3)*abs(sin(u.flip/2)),0)));
      base=base.clone().multiply(turn);
    }
    const mounted=u.mounted,step=sin(beat)*run*(mounted?.17:1),breath=sin(t*2.8+i);
    const thrust=max(0,press),{rise,sweep,tiger,wind,turn,lift,recoil}=choreography(u);
    // A campaign duel hands over the exact place of hand and spear. A leap keeps its own choreography.
    const rig=!aerial&&!u.motion&&!u.wind&&!u.follow&&u.rig||null;
    const arm=i?1:-1,upstroke=rise*(turn-.41),across=sweep*(turn-.46);
    const guard=ease(u.guard/.08)*ease(((u.blockLength||.38)+.015-u.guard)/.09),dodge=sin(u.dodge/.42*PI);
    const tracking=mounted&&u.ride?u.ride.aim:0;
    const twist=tracking*.63+(rig?rig.twist+.02*breath+.15*step:arm*((mounted?-.22:-.44)+.61*thrust-.76*wind-.44*guard+.07*breath+.97*across-.29*recoil)+.15*step);
    const lean=.08+(mounted?.064*(u.ride?.load||0):0)+flight*(.222+.032*sin(beat-.55))+(mounted?-.91*pitch+.012*run*sin(beat-.7):0)+.34*thrust+.13*run+.12*guard-.36*rear-.21*wind-.25*upstroke+.22*tiger-.16*recoil+(rig?rig.lean:0);
    const shift=(mounted?.008:-.046)+.041*step+(mounted?.055*(u.ride?.bank||0):0)-.22*dodge+.13*across+.098*wind*arm;
    const drop=flight*(.055-.005*cos(beat-1.41))+(mounted?.674-(.44+.32*flight)*bob+.003*run*sin(beat-1.18):-.074)-.055*guard-.12*thrust-.23*dodge-.029*abs(step)+(mounted?.006:.022)*breath+.18*upstroke-.115*tiger-.055*wind-(rig?.sink||0);
    chest.rotation.set(lean,twist,.048*step+.32*dodge-.14*rear,'YXZ');
    chest.position.set(shift,drop,-.08-.84*lean+.21*thrust+(mounted?-.23*pitch+.009*run*cos(beat-.88):0));
    chest.updateMatrix();chest.matrix.premultiply(base);
    const body=chest.matrix;
    put(m.torso,body,0,0,0,0,0,0,1.08,1,1.05);
    put(m.scarf,body,0,1.405,-.015,-.29+run*.2,.19*sin(t*3.1),.068,1.2,1.1,.54);
    const head=new T.Matrix4().makeRotationFromEuler(new T.Euler(-lean*.72+.027*breath-.66*pitch,tracking*.76-twist*.72+.041*sin(t*1.92),-.09*rear,'YXZ'));
    head.setPosition(0,1.43,.034);head.premultiply(body);
    put(m.head,head,0,0,0);put(kit.regalia,head,0,0,0);
    kit.drape(body,head,t,run,(mounted&&u.ride?u.ride.bank:u.bank)||0,mounted,thrust);
    for(const a of [-1,1]){
      if(mounted){
        const fold=air*(.68+.26*a),thigh=.63+.05*step*a+fold,shin=.139+.048*step*a+air*1.05;
        const hip=1.541+air*(drop-.674),knee=hip-.405*cos(thigh),kz=-.103+.409*sin(thigh),side=.339-.109*air;
        put(m.thigh,base,a*(.244-.06*air),hip,-.103,-thigh,0,a*.21,1.06,1.18,1.1);
        put(m.boot,base,a*side,knee,kz,shin,0,0,1.04,1.07,1.02);
        put(m.foot,base,a*(side+.011),knee-.405*cos(shin),kz-.405*sin(shin),.05+air,.24*a);
      }else{
        // Solve knee flexion between the moving pelvis and each planted ankle.
        const x=a*(.172+.09*dodge+.036*guard+(rig?.wide||0)),hip=.868+drop,lunge=rig?.lunge||0;
        const foot=(rig?(a===arm?.2:-.24):-a*(.207+.095*thrust+.078*guard))*(1-run)+.36*step*a+(rig?a===arm?.5*lunge:-.34*lunge:0);
        const rise=max(0,cos(beat)*a)*run*.204,ankle=.084+rise+air*(.29+.12*a)+(rig?.tuck||0)*(.34+.14*a),len=Math.hypot(hip-ankle,foot);
        const bend=sqrt(max(0,.41**2-len**2/4));
        const kz=foot/2+bend*(hip-ankle)/len,ky=(hip+ankle)/2+foot*bend/len;
        put(m.thigh,base,a*.121+shift,hip,0,-Math.atan2(kz,hip-ky),0,a*.14,1.09,Math.hypot(kz,hip-ky)/.349,1.14);
        put(m.boot,base,x,ky,kz,-Math.atan2(foot-kz,ky-ankle),0,0,1,Math.hypot(foot-kz,ky-ankle)/.387,1);
        put(m.foot,base,x,ankle,foot,.92*rise,a*.27);
        if(!aerial)put(field.contact,base,x,.019,foot,-PI/2,0,0,.32,.48,1);
      }
      const hand=a===arm;
      let hy=hand&&rig?rig.hy+.012*breath:hand?1.054+.135*thrust+.27*guard+.22*wind+.059*breath+.42*upstroke+.14*lift+.13*recoil:1.105+.16*guard-.085*step;
      let hz=hand&&rig?rig.hz-.05*step:hand?.135+.51*thrust-.35*wind-.12*step-.125*recoil:.397-.14*thrust+.092*step;
      let hx=hand&&rig?rig.hx:hand?arm*(.39-.18*thrust-.26*guard+.105*wind+.12*across):-arm*(.177+.166*thrust);
      // Two hands on the shaft: the other hand finds its grip a little further along.
      if(rig&&!hand&&!mounted){
        const p=rig.pitch-lean,y=rig.yaw,g=rig.grip??.42;let gx=rig.hx+sin(y)*cos(p)*g,gy=rig.hy-sin(p)*g,gz=rig.hz+cos(y)*cos(p)*g;
        const dx=gx-a*.254,dy=gy-1.308,far=Math.hypot(dx,dy,gz),k=far>.68?.68/far:1;hx=a*.254+dx*k;hy=1.308+dy*k;hz=gz*k;
      }
      const elbow=vec(hx-a*.254,hy-1.308,hz);
      const reach=elbow.length(),along=elbow.clone().normalize();
      const pole=vec(a*.78,-.84,-.97);
      pole.addScaledVector(along,-pole.dot(along)).normalize();
      elbow.multiplyScalar(.5).addScaledVector(pole,sqrt(max(.002,.352**2-.25*reach**2))).add(vec(a*.254,1.308,0));
      const {x,y,z}=elbow;
      bone(m.arm,body,a*.254,1.308,0,x,y,z);
      bone(m.fore,body,x,y,z,hx,hy,hz);
      put(kit.shoulders,body,a*.264,1.318,0,-.43*z,.08*a,a*(.31+.47*thrust+.18*guard),a,1,1);
      put(kit.glove,body,hx,hy,hz,-.33,-twist);
      if(hand){
        const foe=field.roam.actors[1-i];
        // During a bind both shafts converge on the same world-space point.
        const target=u.locked?vec((u.x+foe.x)/2,field.roam.p.mounted?2.26:1.83,(u.z+foe.z)/2):vec(foe.x,foe.mounted?1.97:1.34,foe.z);
        const goal=target.applyMatrix4(body.clone().invert()).sub(vec(hx,hy,hz));
        const attack=u.locked?1:ease(thrust)*(aerial&&!aerial.dive?1-ease((aerial.t-.36)/.17):1);
        const rest=-.47-.059*breath-.18*(1-run)+.48*wind-.82*lift-.38*guard-lean;
        const pitch=rig?rig.pitch-lean:mix(rest,-Math.atan2(goal.y,Math.hypot(goal.x,goal.z)),attack)-1.76*upstroke-.29*recoil+.08*tiger;
        const yaw=rig?rig.yaw+.37*tracking:mix(-twist+arm*(.48+.52*wind-1.51*guard+.095*step),Math.atan2(goal.x,goal.z),attack)-arm*(2.21*across-.38*recoil);
        const length=u.locked?1.13:mix(1.17,min(1.41,max(.91,goal.length()/2.075)),attack);
        const tool=u.tool&&m[u.tool]||m.spear,size=u.tool==='dao'?1.32:1.18;
        put(tool,body,hx,hy,hz,pitch,yaw,rig?.roll||0,size,size,u.tool==='dao'?1.4:length);
        glint(field,body,hx,hy,hz,pitch,yaw,t,max(thrust,u.flare||0));
        trail(field,u,tool,t,u.tool==='dao'?1.02:2.04);
      }
      if(mounted)bone(m.rein,saddle,-arm*.195,1.732-.43*air,.244,(u.bit.x||0)+a*.132,u.bit.y,u.bit.z);
    }
    put(field.shade,null,u.x-.66,.019,u.z-.28,-PI/2,0,.67,mounted?2.52:1.48,mounted?4.1:2.65,1);
    put(field.contact,null,u.x,.016,u.z,-PI/2,0,0,mounted?2.41:.84,mounted?1.05:.6,1);
  }
  // A stride is a full cycle of one hoof. At speed, separate the diagonal
  // pair into four contacts, followed by flight with the legs gathering.
  function hoofTiming(front,lead,walk,canter,gallop){
    const trot=(lead===front ? .5 : front ? 1 : 0)-.28;
    const slow=(front?.25:0)+(lead?.5:0)-.28;
    const fast=(front?.22+.165*gallop:0)+(lead?.22-(front?.065:.07)*gallop:0);
    const land=mix(mix(trot,slow,walk),fast,canter);
    const duty=mix(mix(.412,.63,walk),mix(front?.31:.295,front?(lead?.222:.194):(lead?.211:.196),gallop),canter);
    return {land,duty};
  }
  function swingShape(front,u,canter,gallop,effort){
    const arc=sin(PI*u),fold=arc*arc*(1+(.42+.06*gallop)*cos(PI*u));
    // The fore knee folds early, the trailing hock comes forward later.
    const lift=effort*(front?.276:.225)*(.43+.53*canter+.072*gallop)*fold*(front?1:1-.22*gallop*cos(PI*u));
    const toe=effort*mix(.46,front?1.06:.77,canter)*arc*arc*(1+.89*cos(PI*u));
    return {lift,fold:effort*fold*(.63+.37*canter),toe};
  }
  function footCycle(front,lead,stride,canter,gallop,rhythm,run){
    const {land,duty}=hoofTiming(front,lead,0,canter,gallop);
    const elapsed=stride-land,phase=elapsed-Math.floor(elapsed);
    const u=sat((phase-duty)/(1-duty));
    // The recovery curve joins stance with zero hoof speed in world space.
    const travel=run*(rhythm*(duty*.5-phase+ease(u))+(front?.093:-.078)*gallop);
    return {travel,across:0,...swingShape(front,u,canter,gallop,run)};
  }
  // The combatant aims a spear independently of the horse's line of travel.
  // Advance on simulation steps, even during a spear bind, never on a redraw.
  W.advanceMount=function(u,dt,player=false){
    if(!u.mounted){u.ride=null;return;}
    const clamp=(x,a)=>max(-a,min(a,x)),wrap=a=>Math.atan2(sin(a),cos(a));
    const h=u.ride||(u.ride={
      x:u.x,z:u.z,yaw:u.yaw,beat:0,run:0,trail:0,load:0,bank:0,bend:0,aim:0,
      vx:0,vz:0,forward:0,speed:0,walk:1,canter:0,gallop:0,leap:0,after:0,
      flight:false,landing:0,rest:0,feet:[0,1,2,3].map(i=>({
        front:i>1,lead:i%2===1,side:i%2?1:-1,
        travel:0,across:0,toe:0,lift:0,fold:0,planted:true,age:1
      }))
    });
    const follow=(a,b,k)=>mix(a,b,1-Math.exp(-k*dt));
    const vx=dt?(u.x-h.x)/dt:0,vz=dt?(u.z-h.z)/dt:0;
    h.x=u.x;h.z=u.z;
    const speed=Math.hypot(vx,vz);
    const jump=u.dodge>0,leap=jump?1-u.dodge/.42:0;
    const lateral=jump?sin(u.dash-u.yaw):0;
    h.vx=follow(h.vx,jump?0:vx,23);h.vz=follow(h.vz,jump?0:vz,23);
    const speedAim=Math.hypot(h.vx,h.vz);
    let heading=u.yaw;
    if(!jump&&speedAim>.14&&!u.stun&&!u.locked&&!u.bounce){
      let course=Math.atan2(h.vz,h.vx);
      // A short retreat is a backward step, not an about-face.
      if(cos(course-u.yaw)<-.63)course+=PI;
      const track=ease((speedAim-.2)/3.1);
      heading+=wrap(course-heading)*(.32+.68*track);
    }
    const yawDelta=wrap(heading-h.yaw);
    const turn=clamp(yawDelta*9.2,4.65);
    h.yaw=wrap(h.yaw+turn*dt);
    const c=cos(h.yaw),s=sin(h.yaw);
    const fwd=h.vx*c+h.vz*s,right=h.vx*s-h.vz*c;
    const effort=jump?0:min(7.6,Math.hypot(speed,.66*turn));
    // A charge begins with the trailing hind hoof pushing against the
    // ground. Plan the very first landing at the intended running speed.
    if((u.rush||speed>3.1)&&!jump&&h.speed<.035){
      h.launch=.38;
      h.beat=0;
    }else h.launch=max(0,(h.launch||0)-dt);
    h.speed=follow(h.speed,effort,effort>h.speed?18:12);
    const gaitSpeed=h.speed;
    // Bank into curves, carry the head into a turn before the shoulders,
    // and shift weight onto the forelegs as forward momentum falls away.
    h.forward=follow(h.forward,fwd,6);
    h.load=follow(h.load,clamp((h.forward-fwd)*.33,1),17);
    h.bank=follow(h.bank,clamp(turn*(.071+.046*gaitSpeed)+.66*lateral*sin(PI*leap),1),10);
    h.bend=follow(h.bend,-clamp(.37*yawDelta+.029*turn,.29),15);
    h.aim=follow(h.aim,clamp(wrap(h.yaw-u.yaw),1.43),16);
    h.run=follow(h.run,ease((gaitSpeed-.035)/1.33),16);
    h.trail=follow(h.trail,max(h.run,sin(PI*leap)),6.3);
    h.walk=follow(h.walk,1-ease((gaitSpeed-1.31)/.99),14);
    h.canter=follow(h.canter,ease((gaitSpeed-2.04)/1.45),15);
    h.gallop=follow(h.gallop,ease((gaitSpeed-3.15)/1.24),15);
    h.leap=sin(PI*leap)**2;
    h.landing=h.flight&&!jump?.23:max(0,h.landing-dt);
    h.after=sin(PI*h.landing/.23);
    h.flight=jump;
    const stride=min(4.42,1.22+.414*gaitSpeed+.19*h.gallop);
    const hz=min(1.87,Math.hypot(gaitSpeed,.26*turn)/stride);
    h.beat+=2*PI*hz*dt;
    const moving=effort>.08&&!jump;
    h.rest=moving||jump?0:h.rest+dt;
    const cycle=h.beat/(2*PI);
    for(const foot of h.feet){
      const {front,lead,side}=foot;
      const x0=side*(front?.147:.154),z0=(front?.544:-.59)+side*.022;
      const wx=u.x+c*z0+s*x0,wz=u.z+s*z0-c*x0;
      if(foot.x==null){foot.x=wx;foot.z=wz;}
      const dx=foot.x-wx,dz=foot.z-wz;
      const fore=dx*c+dz*s,across=dx*s-dz*c;
      const {land,duty}=h.launch?hoofTiming(front,lead,0,1,1):hoofTiming(front,lead,h.walk,h.canter,h.gallop);
      const phase=cycle-land-Math.floor(cycle-land);
      const recovery=phase>=duty;
      const stretched=abs(fore)>.67||abs(across)>.207;
      const neutral=side*(front?.045:-.056);
      // A dodge is a single lateral bound. Gather, extend, and let the
      // forefeet land first instead of spinning through several strides.
      if(jump){
        const v=sat((leap-(front?0:.073))/(front?.84:.916));
        const arc=sin(PI*v)**2;
        foot.planted=v===0||v===1;foot.age=0;foot.swing=null;foot.recovering=false;
        foot.travel=mix(foot.travel,neutral+(front?.16:-.12)*arc,ease(v*4));
        foot.across=mix(foot.across,lateral*.169*sin(2*PI*v),ease(v*4));
        Object.assign(foot,swingShape(front,v,1,.48,.94));
        foot.x=wx+c*foot.travel+s*foot.across;
        foot.z=wz+s*foot.travel-c*foot.across;
        continue;
      }
      // Track real ground contacts. Each airborne hoof has its own clock,
      // so halting mid-stride never teleports four legs to a neutral pose.
      foot.age+=dt;
      const settle=h.rest>.09&&foot.age>.09&&Math.hypot(fore-neutral,across)>.139;
      const beat=moving&&recovery&&!foot.recovering;
      foot.recovering=recovery&&moving;
      const readyToSettle=settle&&h.feet.every(f=>f.planted);
      if(foot.planted&&((beat&&foot.age>.039)||stretched||
          readyToSettle)){
        // Let recovery last until the assigned beat. A fixed half-second
        // ceiling merged the two hind contacts during a slow gallop.
        const duration=settle?.182:min(.49+.24*h.canter,max(.095,dt+(1-phase)/max(h.launch?1.52:.85,hz)));
        foot.swing={portion:0,time:0,duration,settle,
          force:settle?.62:min(1,.51+.22*gaitSpeed),canter:h.canter,gallop:h.gallop};
        foot.planted=false;
      }
      if(!foot.planted){
        const sw=foot.swing;
        // Finish a bound or a braking step gently, even after input stops.
        if(!sw){
          foot.planted=true;foot.x=wx+c*foot.travel+s*foot.across;
          foot.z=wz+s*foot.travel-c*foot.across;
          foot.lift=foot.toe=foot.fold=0;
          continue;
        }
        const remaining=sw.duration-sw.time;
        sw.time+=dt*(!moving&&remaining>.14&&!sw.settle?2.25:1);
        const v=sat(sw.time/sw.duration),fraction=ease(v);
        const until=max(0,sw.duration-sw.time)+duty*.5/max(.87,hz);
        const advance=clamp((fwd+x0*turn)*until,4.4);
        const reach=(front?.093:-.078)*h.gallop;
        const longitudinal=moving?advance+reach:mix(neutral,fore,sw.settle?0:fraction);
        const transverse=moving?clamp((right-turn*z0)*until,.185):across*(sw.settle?0:fraction);
        const tx=wx+c*longitudinal+s*transverse,tz=wz+s*longitudinal-c*transverse;
        // Consume only the remaining fraction of this arc. If a charge
        // is stopped abruptly we retain the swing's current position.
        const delta=(fraction-sw.portion)/max(.000001,1-sw.portion);
        sw.portion=fraction;
        const d=Math.hypot(tx-foot.x,tz-foot.z);
        const gain=min(delta,dt*13.2/max(.0001,d));
        foot.x=mix(foot.x,tx,gain);foot.z=mix(foot.z,tz,gain);
        Object.assign(foot,swingShape(front,v,sw.canter,sw.gallop,sw.force));
        if(v>=1){
          foot.age=0;foot.planted=true;foot.swing=null;
          if(player&&!sw.settle&&h.run>.3)W.hoofSound?.(front,lead,h.run);
        }
      }
      // Keep an emergency direction change within joint range until the
      // next recovery. Ordinary stances use the exact ground point.
      foot.travel=clamp((foot.x-wx)*c+(foot.z-wz)*s,.86);
      foot.across=clamp((foot.x-wx)*s-(foot.z-wz)*c,.255);
    }
  };
  // A single indexed skin. The four openings in the barrel share vertices
  // with the legs, so there is no outline separating a thigh from the rump.
  function horseSkin(field,m,slot,coat){
    const skins=m.mount.skins??=[];
    if(skins[slot])return skins[slot];
    const xy=[],tris=[],uv=[],joins=[],N=20,M=18,count=13;
    const rings=[
      [-.965,.003,1.21,1.225],[-.92,.134,1.005,1.417],
      [-.829,.222,.947,1.514],[-.675,.272,.932,1.558],
      [-.49,.269,.949,1.537],[-.329,.245,.938,1.514],
      [-.181,.263,.889,1.49],[.02,.284,.852,1.476],
      [.219,.291,.847,1.53],[.356,.28,.831,1.588],
      [.496,.248,.848,1.579],[.673,.21,.909,1.493],
      [.787,.15,.991,1.384],[.833,.006,1.176,1.186]
    ];
    const v=(k,i)=>k*N+(i+N)%N;
    const weld=(a,b,c,d)=>tris.push(a,b,c,c,b,d);
    for(let k=0;k<rings.length;k++){
      const [z,w,low,high]=rings[k];
      for(let i=0;i<N;i++){
        const a=i*PI*2/N;
        xy.push(w*sin(a),.5*(high+low-(high-low)*cos(a)),z);
        uv.push(.17+.11*sin(a),.21+z*.17);
        if(!k)continue;
        if((i>=1&&i<6||i>=14&&i<19)&&(k>1&&k<=5||k>8&&k<=12))continue;
        weld(v(k-1,i),v(k-1,i+1),v(k,i),v(k,i+1));
      }
    }
    for(const end of [-1,1])for(const side of [-1,1]){
      const start=end>0?8:1,left=side>0?1:-6;
      const seam=[];
      for(let j=0;j<5;j++)seam.push(v(start,left+j));
      for(let j=0;j<4;j++)seam.push(v(start+j,left+5));
      for(let j=0;j<5;j++)seam.push(v(start+4,left+5-j));
      for(let j=0;j<4;j++)seam.push(v(start+4-j,left));
      const offset=xy.length/3;
      joins.push(offset);
      for(let r=0;r<count;r++)for(let j=0;j<M;j++){
        const x=offset+r*M,k=(j+1)%M;
        xy.push(0,0,0);uv.push(.17+.043*cos(j*PI*2/M),.112-r*.007);
        weld(r?x-M+j:seam[j],r?x-M+k:seam[k],x+j,x+k);
      }
    }
    const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(xy,3).setUsage(T.DynamicDrawUsage);
    const col=new T.Color(coat?0xc6bebb:0x664e47).convertSRGBToLinear().multiplyScalar(2.45);
    const colors=new T.Float32BufferAttribute(new Float32Array(xy.length),3);
    for(let i=0;i<pos.count;i++)colors.setXYZ(i,col.r,col.g,col.b);
    geo.setIndex(tris);geo.setAttribute('position',pos);geo.setAttribute('color',colors);
    geo.setAttribute('pigment',new T.Float32BufferAttribute(new Float32Array(pos.count).fill(-1),1));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const skin=batch(field.scene,geo,field.lit,1);
    skin.castShadow=skin.receiveShadow=true;field.instances.push(skin);
    const loop=Array.from({length:M},(_,j)=>{const t=(j-2.5)*2*PI/M-PI/2;return [cos(t),sin(t)]});
    function flex(end,side,top,mid,joint,ankle,heel){
      const front=end===1;
      let index=joins[end+1+(side+1)/2];
      const section=(a,b,f,w,h,tilt,bulge=0)=>{
        const z=mix(a.z,b.z,f)+bulge,x=mix(a.x,b.x,f),y=mix(a.y,b.y,f);
        const angle=tilt*Math.atan2(b.z-a.z,a.y-b.y);
        const dz=h*cos(angle),dy=h*sin(angle);
        for(const [u,v] of loop)pos.setXYZ(index++,x+u*w,y+dy*v,z+dz*v);
      };
      // Keep the weight of the upper limb in the shoulder and the pelvis.
      // Fade into the bending elbow or stifle over several intermediate rings.
      const p=vec(side*(front?.143:.157),front?.937:1.006,
           (front?.50:-.604)*.6+top.z*.27+mid.z*.13);
      section(p,mid,.01,front?.119:.144,front?.164:.218,.03);
      section(p,mid,.32,front?.102:.129,front?.129:.193,.25,front?.013:-.037);
      section(p,mid,.70,front?.087:.106,front?.099:.141,.55,front?.012:-.039);
      section(mid,joint,.01,front?.081:.097,front?.09:.115,.16);
      section(mid,joint,.26,front?.068:.08,front?.088:.097,.68,-.011);
      section(mid,joint,.65,.053,front?.061:.07,.87,-.009);
      section(mid,joint,.89,.046,front?.055:.062,.74);
      section(mid,joint,1,.052,front?.057:.070,.13,front?.005:-.01);
      section(joint,ankle,.12,.041,.048,.76);
      section(joint,ankle,.48,.032,.04,.98);
      section(joint,ankle,.83,.034,.039,.91);
      section(joint,ankle,1,.047,.05,.58);
      section(ankle,heel,.97,.042,.049,.38);
    }
    // Relax the shoulder and flank across their shared edges. Always start
    // from the unposed barrel so blending never shrinks the animal over time.
    const raw=pos.array,rest=raw.slice(0,rings.length*N*3),scratch=raw.slice();
    const links=Array.from({length:pos.count},()=>new Set());
    for(let j=0;j<tris.length;j+=3)for(let k=0;k<3;k++){
      let n=tris[j+k],m=tris[j+(k+1)%3];links[n].add(m);links[m].add(n);
    }
    const seam=links.map((ns,index)=>{
      const limb=index>=joins[0],r=limb?Math.floor(((index-joins[0])%(M*count))/M):-1;
      if(!limb&&![...ns].some(n=>n>=joins[0])||r>6)return null;
      const a=r<0?.53:r<3?.64:r<5?.42:.16;
      return {j:3*index,neighbors:Array.from(ns,k=>3*k),a,coef:a/ns.size};
    }).filter(Boolean);
    function flush(base){
      raw.set(rest);
      for(let step=0;step<4;step++){
        scratch.set(raw);
        for(const {j,neighbors,a,coef} of seam){
          let x=0,y=0,z=0;
          for(const n of neighbors){x+=scratch[n];y+=scratch[n+1];z+=scratch[n+2];}
          raw[j]=scratch[j]*(1-a)+x*coef;raw[j+1]=scratch[j+1]*(1-a)+y*coef;raw[j+2]=scratch[j+2]*(1-a)+z*coef;
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();skin.count=1;skin.setMatrixAt(0,base);
      skin.instanceMatrix.needsUpdate=true;
    }
    return skins[slot]={flex,flush,mesh:skin};
  }
  function horseLeg(skin,m,field,base,ground,local,end,side,stride,canter,gallop,rhythm,run,foot){
    const front=end>0,lead=side>0;
    const {travel,across,lift,fold,toe}=foot||footCycle(front,lead,stride,canter,gallop,rhythm,run);
    const z0=front?.544:-.59;
    const x=side*(front?.147:.154)+across,z=z0+travel+side*.022;
    // Keep the toe clear as the hoof rolls over on takeoff, then reach out
    // for the ground. The hoof and its contact shadow share ground space.
    const height=.057+lift+.089*sin(toe);
    put(m.hoof,ground,x,height,z,toe);
    const size=1-.73*fold;
    put(field.contact,ground,x,.016,z,-PI/2,0,0,.23*size,.37*size,1);
    const ankle=vec(x,height+.106*cos(toe)+.047*sin(toe),z+.106*sin(toe)-.047*cos(toe)).applyMatrix4(local);
    const rake=(front?1.02:.86)*travel-(front?1.22:.345)*fold+(front?-.046:.181);
    const cannon=front?.343:.367;
    const joint=vec(ankle.x,ankle.y+cannon*cos(rake),ankle.z-cannon*sin(rake));
    const top=vec(ankle.x-across,front?1.108+.029*fold-.027*max(0,-travel)*(1-fold):1.191+.016*fold,
                  (front?.605:-.582)+(front?.35:.265)*travel);
    // Solve the elbow or stifle in the sagittal plane. The stifle folds
    // forward while the hock stays behind it. Forelegs fold the other way.
    const l1=front?.346:.385,l2=front?.361:.447;
    const dy=top.y-joint.y,dz=joint.z-top.z,len=Math.max(.01,Math.hypot(dy,dz));
    const d=(l1*l1-l2*l2+len*len)/(2*len);
    // Ease the last few degrees of extension instead of snapping straight.
    const bend=l1*l1-d*d;
    const h=-end*sqrt(.0006+.5*(bend+sqrt(bend*bend+.000018)));
    const mid=vec(ankle.x-.56*across,top.y+(-d*dy+h*dz)/len,top.z+(d*dz+h*dy)/len);
    const heel=vec(x,height,z).applyMatrix4(local);
    skin.flex(end,side,top,mid,joint,ankle,heel);
  }
  function rider(army,i,duel,t,field){
    const m=army.mesh,side=army.side,move=duel.move[i];
    const act=duel.arena,unit=act?.actors[i];
    if(unit?.gone)return;
    const hit=duel.impact,lose=duel.point===-side;
    const close=unit?.locked ? .64+.075*sin(12*t+i*PI) : unit?max(sin(unit.cut/.48*PI),ease((unit.follow||0)/.305),unit.wind?ease(1-unit.wind/.28):0):ease((duel.closing-.39)/.61)*(1-ease(hit/1.04));
    const rear=unit?sin(PI*unit.stun/.73)*.72:lose?sin(sat(hit/1.08)*PI):0;
    const press=unit?close:move==='parry'?0:move==='feint'?sin(duel.closing*PI)*.76+.45*close:close;
    const anim=unit?.mounted&&unit.ride;
    const x=unit?unit.x:-side*(1.966-.57*close+.27*rear+(lose&&duel.decided?.71*ease(hit/.96):0));
    const z=unit?unit.z:side*.347,beat=anim?anim.beat:unit?unit.step:t*9.4+i*PI,run=anim?anim.run:unit?unit.run:.08+.92*sin(close*PI);
    const riding=!unit||unit.mounted,gait=run*sin(beat),rhythm=unit?.strideMetres||2.63;
    const canter=anim?anim.canter:ease((rhythm-2.45)/.84),stride=beat/(PI*2);
    const gallop=anim?anim.gallop:ease((rhythm-3.45)/.6);
    const walk=anim?anim.walk:0,load=anim?anim.load:0,bank=anim?anim.bank:0;
    const leap=anim?anim.leap:0,after=anim?anim.after:0;
    // Withers rise at hind contact, dip as the leading fore takes the load,
    // then rise through suspension. The trot has two smaller lifts instead.
    // Keep the fast stride shallow. Let the limbs extend beneath a steady
    // saddle and let the rider absorb the residual lift through bent hips.
    const pitch=riding?run*mix(mix(.013*sin(beat*2+.64),-.03*cos(beat*2-.54),walk),
        -(.051+.013*gallop)*cos(beat-.15-.31*gallop),canter)+.051*load+.031*after:0;
    const bob=riding?.011*(1-run)*sin(t*2+i)+run*mix(-(.025-.009*walk)*cos(2*beat+.968),
        -(.046+.006*gallop)*cos(beat-2.35-.12*gallop),canter)-.024*abs(load)+.137*leap-.046*after:0;
    const travelYaw=unit?PI/2-(anim?anim.yaw:unit.yaw):side*PI/2+.083*close+.061*sin(t*1.4+i);
    const down=unit?.fall||0;
    root.position.set(x,bob+.115*rear+(unit?.y||0)+.17*down,z);
    root.rotation.set(-.214*rear-1.5*down,travelYaw+(unit?.spin||0),0,'YXZ');
    root.scale.setScalar(1);root.updateMatrix();
    const base=root.matrix;
    if(riding){
      // Rock about the saddle, not the ground. Solve each planted hoof back
      // into moving body coordinates before bending the knee or hock.
      const roll=run*(.009+.025*walk)*cos(beat+.63)+.095*bank;
      const sway=(.007+.024*walk)*gait+.017*(1-run)*sin(1.61*t+i);
      const ground=new T.Matrix4().makeRotationY(travelYaw).setPosition(x,0,z);
      const turn=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,0,roll,'YXZ'));
      const pivot=vec(0,1.18,-.06);
      turn.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(turn)).add(vec(sway,0,0)));
      base.multiply(turn);
      const local=base.clone().invert().multiply(ground);
      const bend=anim?anim.bend:0;
      const neckAngle=run*mix(-(.014+.049*walk)*cos(beat*2+.4),
        .195*gallop-(.062+.017*gallop)*cos(beat-1.02)+.011*gallop*cos(beat-.58),canter)+.012*sin(2*t)-.083*load;
      const neck=new T.Matrix4().makeRotationFromEuler(new T.Euler(neckAngle,bend,0,'YXZ'));
      const withers=vec(0,1.32,.48);
      neck.setPosition(withers.clone().sub(withers.clone().applyMatrix4(neck)));
      const nod=.027*sin(2*t+i)-.34*pitch+run*mix(.018*sin(2*beat-.6),-.039*cos(beat-1.35)-.185*gallop,canter);
      const muzzleYaw=.024*sin(i+t*2)+1.38*bend;
      const head=vec(0,1.904,1.034).applyMatrix4(neck);
      const bit=vec(0,-.297,.308).applyEuler(new T.Euler(nod,muzzleYaw,0,'YXZ')).add(head);
      if(unit)unit.bit=bit;
      const skin=horseSkin(field,m,m.mount.count,army.white);
      put(m.mount,base,0,0,0,0,0,0,1+.01*sin(t*3.46),1,1);
      put(m.neck,base.clone().multiply(neck),0,0,0);
      put(m.muzzle,base,head.x,head.y,head.z,nod,muzzleYaw,0,.91,1,1);
      const wave=beat,trail=anim?anim.trail:run;
      const dock=.25+trail*(.345+.26*canter+.243*gallop+.085*sin(wave-1.01)),wind=.117*sin(t*2+i)+.028*gait-.26*bank;
      const tail=new T.Matrix4().makeRotationFromEuler(new T.Euler(dock,wind,0,'YXZ'));
      tail.setPosition(0,1.369,-.857);
      put(m.tail,base.clone().multiply(tail),0,0,0,0,0,0,.83,1,.84);
      const tip=vec(0,-.382,.031).applyMatrix4(tail);
      put(m.locks,base,tip.x,tip.y,tip.z,.058+trail*(.275+.21*canter+.392*gallop+.151*sin(wave-2.2)+.062*sin(5.3*t)),wind+.09*sin(t*3-1.14)-.14*bank,.05*sin(t*3+i),.84,1,.84);
      for(const end of [-1,1])for(const side of [-1,1])
        horseLeg(skin,m,field,base,ground,local,end,side,stride,canter,gallop,rhythm,run,anim&&anim.feet[(end+1)+(side+1)/2]);
      skin.flush(base);
    }
    if(field.pov&&!act?.intro&&i===0){
      // Place the eye just above the saddle. Keep the horse and reins in the
      // world, with a separate forearm and grip in the rider's camera frame.
      const reduced=field.reduced,low=field.cam.aspect<1;
      const height=2.46+(reduced?0:bob+.09*rear);
      if(!act){
        field.cam.position.set(x+.015,height,z+.25);
        field.cam.lookAt(-x,1.935,-.07);
      }
      field.cam.updateMatrixWorld();
      const view=field.cam.matrixWorld;
      const guard=unit?ease(unit.guard/.08)*ease(((unit.blockLength||.38)+.015-unit.guard)/.09):Number(move==='parry'),sweep=move==='feint'?sin(duel.closing*PI*2):0;
      const motion=unit?choreography(unit):null;
      const slice=motion?motion.sweep*(motion.turn-.44):0,rise=motion?motion.rise*(motion.turn-.4):0;
      const extent=unit||move==='thrust'?close:0;
      const gx=(low?.152:.31)+sweep*.08-.16*extent+.033*gait-.14*guard-.34*slice;
      const gy=(-.214+.169*guard)+.082*press+.298*rise+.016*sin(t*2.1)+.013*run*cos(beat*2);
      const gz=-.54-extent*.45;
      bone(m.fore,view,gx+.15,gy-.159,gz+.3,gx,gy,gz);
      const roll=-.055-.35*guard-.04*extent+.031*gait-1.32*rise,pointYaw=PI+(.095+1.06*guard+.26*sweep-.044*extent+1.73*slice);
      const kit=army.general||(army.general=generalKit(field,army,i));
      put(kit.glove,view,gx,gy,gz,-.33,pointYaw-PI,0,1.04,1.04,1.04);
      put(m.spear,view,gx,gy,gz,roll,pointYaw,0,1.18,1.18,1.1);
      glint(field,view,gx,gy,gz,roll,pointYaw,t,extent);
      if(unit)trail(field,unit,m.spear,t);
      if(!unit||unit.mounted)for(const k of [-1,1])bone(m.rein,base,-.16,1.69,.238,k*.128,unit?.bit?.y??1.56,unit?.bit?.z??1.26);
      return;
    }
    if(unit)return general(field,army,unit,i,base,t,beat,run,press,rear,pitch,bob,run*gallop);
    const lean=.087+press*.273-.281*rear;
    chest.position.set(0,.608-.043*press,-.133-lean*.96);
    chest.rotation.set(lean,-.185*press,.05*gait,'YXZ');chest.updateMatrix();chest.matrix.premultiply(base);
    const body=chest.matrix;
    put(m.torso,body,0,0,0,0,0,0,1.09,1.055,1.05);
    const cloakPitch=.65+.28*run+.06*sin(t*5);
    put(m.mantle,body,0,1.421,-.105,cloakPitch,0,.105*gait,1.47,1.48,1.24);
    const back=insigniaMatrix.makeRotationX(cloakPitch);
    back.setPosition(0,1.421,-.105);back.premultiply(body);
    put(m.sign,back,0,-.47,-.276,.31,0,.1*gait,1.44,1.45,1);
    const yaw=.12*press+.054*sin(t*1.7+i);
    if(unit)put(m.scarf,body,0,1.46,.008,-.25+run*.22,.21*sin(t*4),.08,1.14,1.12,1.1);
    put(m.head,body,0,1.49,.031,-lean*.84,yaw);
    put(m.plume,body,0,1.49,.031,-lean*.84,yaw);
    for(const a of [-1,1]){
      put(m.thigh,base,a*.25,1.526,-.097,-.54,0,a*.18,1.1,1.13,1.06);
      put(m.boot,base,a*.337,1.171,.133,.108,0,0,1,1.04,1);
      put(m.foot,base,a*.346,.838,.097);
      const hand=a===1,parry=move==='parry';
      const hy=hand?1.139+.16*press+.124*Number(parry):1.067;
      const hz=hand?.153+.396*press:.405;
      const hx=a*(hand?.326:.12);
      bone(m.arm,body,a*.252,1.319,0,a*.353,1.096,hz*.46-.126);
      bone(m.fore,body,a*.353,1.096,hz*.46-.126,hx,hy,hz);
      if(hand){
        const pitch=unit?parry?-.85:unit.wind?-.24+.14*unit.wind:-.73+.67*press:move==='feint'?-.195-.39*sin(duel.closing*PI*2):move==='thrust'?-.268+.135*press:-.39;
        put(m.spear,body,hx,hy,hz,pitch-lean,parry?-.87:-.21+.11*press,0,1.1,1.06,1.18);
        if(unit&&i===0)glint(field,body,hx,hy,hz,pitch-lean,parry?-.87:-.21+.11*press,t,close);
      }
      bone(m.rein,base,-.136,1.661,.323,a*.225,1.51,.731);
      bone(m.rein,base,a*.225,1.51,.731,a*.125,1.565,1.26);
    }
    if(hit>0&&hit<.32)for(let j=0;j<13;j++){
      const v=rand(j+7)*5.3;
      put(field.spark,null,side*hit*v,2+hit*(rand(j+22)*4-6*hit),hit*sin(j),0,0,-side*v*.25,.012,.118,.012);
    }
    put(field.shade,null,x+.5,.019,z+.72,-PI/2,0,.67,2.57,4.2,1);
    put(field.contact,null,x,.016,z,-PI/2,0,0,2.55,1.01,1);
  }
  function texture(w,h,draw) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;return map;
  }
  // Source images also work offline. Three r149 expects albedo in sRGB.
  function surface(field,name){
    const img=W.surfaces[name],map=new T.Texture(img);
    map.encoding=T.sRGBEncoding;
    const ready=()=>{map.needsUpdate=true;field.dirty=true;};
    if(img.naturalWidth)ready();else img.addEventListener('load',ready,{once:true});
    return map;
  }
  function flagTexture(f) {
    return texture(256,384,(c,w,h)=>{
      c.fillStyle=({shu:'#efeeeb',wei:'#191a1d',wu:'#47474a'})[f.id]||f.color;c.fillRect(0,0,w,h);
      c.strokeStyle='#767779';c.lineWidth=5;c.strokeRect(13,10,w-26,h-52);
      c.lineWidth=2;c.strokeRect(19,17,w-38,h-65);
      c.strokeStyle='#a6a4a1';c.lineWidth=2;
      for(const x of [29,w-29])for(const y of [26,h-57])c.strokeRect(x-8,y-8,16,16);
      c.beginPath();c.arc(128,174,94,0,2*PI);c.stroke();
      c.fillStyle=f.id==='shu'?'#121214':'#f6f6f6';c.font='900 154px "Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText((W.emblem?W.emblem(f):f.emblem)||'戰',w/2,h*.44,166);
      W.factionPin(c,128,303,39,f);
      c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.26;
      const cloth=W.surfaces.kit;
      if(cloth.naturalWidth)c.drawImage(cloth,0,cloth.height/2,cloth.width/2,cloth.height/2,0,0,w,h);
      c.restore();
      for(let i=0;i<1200;i++){
        c.fillStyle=i%2?'#140e0b28':'#cba26822';
        c.fillRect(rand(i)*w,rand(i+27)*h,1,2+rand(i+74)*14);
      }
      c.globalCompositeOperation='destination-out';c.fillStyle='#000';
      c.beginPath();c.moveTo(0,h);
      for(let i=0;i<=128;i++)c.lineTo(i*2,h-rand(i)*13-25*sin(i*PI/128)-(i%8?0:rand(i+42)*28));
      c.lineTo(w,h);c.fill();
    });
  }
  function terrain(field,kind) {
    const sc=field.scene,dirt=surface(field,'earth');
    dirt.wrapS=dirt.wrapT=T.RepeatWrapping;dirt.repeat.set(6,6);
    dirt.anisotropy=field.soft?1:Math.min(6,field.r.capabilities.getMaxAnisotropy());
    const ground=new T.PlaneGeometry(108,108,field.soft?92:138,field.soft?92:138),site=ground.attributes.position,tint=[];
    for(let i=0;i<site.count;i++){
      const x=site.getX(i),z=-site.getY(i),d=Math.hypot(x,z);
      const k=.72+.16*cos(x*1.45+sin(z))+.12*sin(z*2-x)*cos(x*3)+.125*rand(i);
      const slope=ease((d-9)/8);
      const edge=ease((abs(z)-6)/6);
      const bank=field.region===0?edge*(.28+.31*cos(x*1.1)+.25*sin(x*3.1+z)):
                 field.region===3?edge*.23*(1+sin(x*.81+z*.55)):0;
      site.setZ(i,(sin(x*1.85+z)+sin(z*3.1)+rand(i)*1.8)*(.005+.09*slope)+bank);
      tint.push(k,kind==='river'?k:k*.886,k*.8,1-ease((d-37)/16));
    }
    ground.computeVertexNormals();
    ground.setAttribute('color',new T.Float32BufferAttribute(tint,4));
    const floor=new T.Mesh(ground,new T.MeshLambertMaterial({map:dirt,transparent:true,vertexColors:true,depthWrite:false}));
    floor.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
        float wash=dot(outgoingLight, vec3(.26,.64,.10));
        wash=mix(wash, .22, .21);
        float shade=smoothstep(.06,.34,wash);
        outgoingLight=vec3(1.)*(.042+.206*shade+.78*pow(max(wash,.001),.72));
        #include <output_fragment>`);
    };
    floor.renderOrder=-4;floor.receiveShadow=true;field.ground=floor;field.coverage=false;
    floor.rotation.x=-PI/2;sc.add(floor);
    // Thin dry grass, broken shafts, and scattered embedded stones.
    const verts=[],cols=[];
    for(let i=0;i<(field.soft?1180:2080);i++){
      const x=rand(i+6)*34-17,z=rand(i+14)*25-16;
      if(abs(x)<8&&z>-9&&z<5&&rand(i+25)<(abs(z)<1.62?.985:.57)||Math.hypot(x,z)>15)continue;
      const patch=ease((abs(z)-3.8)/4);
      const h=(.035+.25*rand(i+8))*(abs(x)<8?.44:1)+patch*[.01,.53,.36,.27][field.region]*rand(i+13),w=.014+patch*.009;
      for(let j=0;j<10;j++){
        const u=x+.2*rand(i+j*14),v=z+.2*rand(i+j*18);
        verts.push(u-w,-.02,v,u+w,-.02,v,u+h*(rand(i+j*11)-.5)*1.5,h*(.5+rand(i+j)),v+.056);
        const a=.38+rand(i+j*13);
        cols.push(.066,.033,.015,.095,.058,.016,.44*a,.32*a,.135*a);
      }
    }
    const blades=new T.BufferGeometry();
    blades.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    blades.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    // Keep distant grass as a light wash. Writing its depth would put a
    // dark silhouette around every tiny blade in the ink pass.
    const grass=new T.Mesh(blades,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.41,depthWrite:false}));
    grass.renderOrder=-3;sc.add(grass);
    const debris=equipment(({tube,add})=>{
      for(let i=0;i<(field.soft?21:58);i++){
        const x=rand(i+18)*26-13,z=rand(i+3)*18-12;
        const r=.024+rand(i+73)*.032;
        add(new T.DodecahedronGeometry(r).scale(1,.57,.78),METAL,i%2?0x685343:0x483c32,x,.002,z,i,i);
        if(i%13===0&&abs(x)>1)tube(CLOTH,0x563b2a,x,.012,z,.015,.013,.66,5,PI/2,i);
      }
    });
    sc.add(new T.Mesh(debris,field.lit));
    // Clusters along the arena edges give lateral motion real parallax.
    const verge=equipment(({tube,add,box})=>{
      for(const side of [-1,1])for(let j=0;j<29;j++){
        const seed=j+side*50+190,x=rand(seed)*25-12.5,z=side*(9.5+rand(seed+41)*2);
        const h=.5+rand(470+seed)*1.2;
        if(field.region===0){
          add(new T.DodecahedronGeometry(1).scale(h*.82,h,h*.63),CLOTH,0x474b51,x,-.13,z,j,j*.62);
        }else if(field.region===1&&j%3===0){
          for(const dir of [-1,1])tube(CLOTH,0x564638,x+.32*dir,.55,z,.075,.1,1.3,6,dir*.14);
          box(CLOTH,0x937554,x,.88,z,1.4,.16,.26);
        }else if(field.region===3){
          for(let k=-1;k<=1;k++){
            const t=h*(1.3+k*.26);
            tube(CLOTH,0x404633,x+.11*k,t*.49,z,.039,.064,t,5,0,0,k*.18);
            for(let f=1;f<4;f++)tube(CLOTH,0x525a46,x+.1*k,t*f*.24,z,.072,.072,.044,5,0,0,k*.18);
          }
        }else if(field.region===2&&j%4===0){
          tube(CLOTH,0xb9a26d,x,.44,z,.29,.48,.93,9,.06);
          tube(CLOTH,0x625139,x,.57,z,.39,.39,.12,9);
          tube(CLOTH,0xbdae85,x,1.03,z,.025,.37,.34,9);
        }
      }
    });
    sc.add(field.verge=new T.Mesh(verge,field.lit));
  }
  function batch(sc,geo,mat,count) {
    const mesh=new T.InstancedMesh(geo,mat,count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.count=0;sc.add(mesh);return mesh;
  }
  const up=vec(0,1,0), tmp=new T.Object3D(), q=new T.Quaternion(), dir=vec();
  function put(mesh,base,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1) {
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(sx,sy,sz);
    tmp.updateMatrix();if(base)tmp.matrix.premultiply(base);
    mesh.setMatrixAt(mesh.count++,tmp.matrix);
  }
  function bone(mesh,base,x,y,z,X,Y,Z) {
    dir.set(X-x,Y-y,Z-z);
    const len=dir.length();q.setFromUnitVectors(up,dir.normalize());
    tmp.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);tmp.scale.set(1,len,1);tmp.quaternion.copy(q);
    tmp.updateMatrix();tmp.matrix.premultiply(base);mesh.setMatrixAt(mesh.count++,tmp.matrix);
  }
  const root=new T.Object3D(), chest=new T.Object3D(), insigniaMatrix=new T.Matrix4();
  function pose(mesh,u,t,shade,archer,draw,hero=false) {
    const cycle=sin(u.stride), run=u.run, thrust=u.attack, brace=u.brace;
    const flinch=u.flinch||0;
    const height=u.tall, stance=hero?0:u.stance, frame=hero?1.1:u.frame;
    const look=hero?0:.19*sin(t*.89+u.phase)+.42*stance;
    const head=hero?mesh.head:mesh['recruit'+u.face];
    const coat=hero?mesh.torso:archer?(u.tunic<.6?mesh.linen:mesh.padded):u.tunic<.17?mesh.linen:u.tunic<.43?mesh.padded:mesh.torso;
    const cape=hero?1.36:archer?0:u.cape>.61?.71+u.cape*.39:0;
    const sword=!hero&&!archer&&u.sword;
    root.position.set(u.x,.012+(u.y||0),u.z);
    root.rotation.set(-1.5*(u.fall||0),u.yaw,0,'YXZ');root.scale.set(height*frame,height,height*(1+(frame-1)*.62));root.updateMatrix();
    const base=root.matrix, bob=-.052*abs(cycle)*run-.123*brace-.063*thrust+.011*sin(t*3+u.phase);
    const lean=.046-.29*flinch+.12*run+.103*thrust+.06*brace+.11*stance;
    chest.position.set(.019*cycle*run,bob,-.88*lean);
    chest.rotation.set(lean,.12*cycle*run-thrust*.25+.067*sin(t*2+u.phase)+.46*stance+(archer?.35*draw:0),.013*cycle+.06*stance);chest.updateMatrix();chest.matrix.premultiply(base);
    const body=chest.matrix;
    put(coat,body,0,0,0);
    if(cape)put(mesh.mantle,body,0,1.376,-.097,.13+.32*run+.105*sin(t*4+u.phase),.14*sin(u.phase+t*3),.13*sin(t*3+u.phase),cape,hero?1.38:.34+u.cape*.81,1);
    if(!archer&&!cape)put(mesh.sign,body,0,1.18,-.182,.072,0,0,.82,.82,.82);
    if(cape){
      mesh.mantle.getMatrixAt(mesh.mantle.count-1,insigniaMatrix);
      put(mesh.sign,insigniaMatrix,0,-.32,-.222,.35,0,0,.83,.83,.83);
    }
    put(head,body,0,1.422,.012,-lean*.89+.078*stance,look+.19*thrust+.096*sin(t+u.phase));
    if(hero){
      put(mesh.plume,body,0,1.422,.012,-lean*.89,.19*thrust+.096*sin(t+u.phase));
      put(mesh.scarf,body,0,1.39,0,.25+.34*run,.13*sin(t*4),0);
    }
    for(const a of [-1,1]) {
      const x=a*(.118+stance*.057), foot=-(.113+.132*stance)*a+.266*cycle*run*a-.094*brace*a-.077*thrust*a;
      const lift=max(0,cos(u.stride)*a)*run*.172;
      const hip=.843+bob, ankle=.096+lift, leg=Math.hypot(hip-ankle,foot);
      const bend=sqrt(max(0,.385**2-leg**2/4));
      const kz=foot/2+bend*(hip-ankle)/leg, ky=(hip+ankle)/2+foot*bend/leg;
      put(mesh.thigh,base,x,hip,0,-Math.atan2(kz,hip-ky),0,0,1,Math.hypot(kz,hip-ky)/.347,1);
      put(mesh.boot,base,x,ky,kz,-Math.atan2(foot-kz,ky-ankle),0,0,1,Math.hypot(foot-kz,ky-ankle)/.386,1);
      put(mesh.foot,base,x,.076+lift,foot,.45*lift,a*.115);
      const spear=a===1;
      const hz=archer?(spear?.57:.39-.23*draw):spear?.104+.383*thrust-.125*run*cycle:.366+.105*brace+.038*cycle+.117*stance;
      const hy=archer?1.32+.08*draw:spear?1.025+.145*thrust+.05*sin(t*4+u.phase)+stance*.24:1.035+.16*brace-.13*stance;
      const hx=a*(spear?.328:.196), ex=a*.331,ey=1.009+.144*thrust,ez=hz*.61-.179;
      bone(mesh.arm,body,a*.246,1.29,0,ex,ey,ez);
      bone(mesh.fore,body,ex,ey,ez,hx,hy,hz);
      if(archer){
        if(spear){
          put(mesh.bow,body,hx,hy,hz,.47-.95*draw+.5*stance,-.32,.16+stance*.83,1,1.16,1);
          put(mesh.quiver,body,.08,1.175,-.226,.18,0,-.52+stance*.5);
        }
      }else if(spear){
        const drift=.095*sin(t*1.74+u.phase);
        if(sword)put(mesh.dao,body,hx,hy,hz,-.96+1.38*thrust+.28*run+.72*stance+drift,.43-.68*thrust+.38*stance,-.17);
        else put(mesh.spear,body,hx,hy,hz,-1.06+.842*thrust+.107*run+.17*brace+drift+stance*.73,-.07+.39*stance,0,1,1,1+.3*stance);
      }else{
        const long=!hero&&u.tower,size=.94+.32*stance;
        const shield=long?mesh.longshield:mesh.shield;
        put(shield,body,hx,hy-(long?.055:0),hz,-.117+stance*.26,-.585+.38*brace+stance*.46,.19*stance,size,size,1);
        shield.getMatrixAt(shield.count-1,insigniaMatrix);
        put(mesh.sign,insigniaMatrix,0,long?-.17:0,long?.072:.125,0,PI,0,.84,.84,.84);
      }
    }
    if(shade)put(shade,null,u.x+.63,.026+(u.y||0),u.z+.83,-PI/2,0,.66,1.08,3.64,1);
  }
  function banner(sc,army,idx) {
    const group=new T.Group(), side=army.side, height=idx?3.65:3.98;
    const pole=new T.Mesh(equipment(({box,tube})=>{
      tube(CLOTH,wood,0,height/2,0,.025,.031,height,7);
      tube(METAL,trim,0,height+.1,0,0,.063,.269,6);
      box(METAL,trim,0,height-.13,0,1.22,.027,.031);
    }),army.lit);
    const fabric=new T.PlaneGeometry(1.046,1.64,13,15);
    const flag=new T.Mesh(fabric,new T.MeshBasicMaterial({map:army.flag,alphaTest:.2,side:T.DoubleSide,fog:false}));
    flag.position.set(0,height-.96,.064);
    group.add(pole,flag);sc.add(group);
    return (t,x,z,depth=false,y=0)=>{
      group.position.set(x,y,z);group.rotation.y=(depth?-1.57:0)-side*.36+.13*sin(t+idx);group.rotation.z=side*.085+.039*sin(t*3+idx);
      const pos=fabric.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i),v=.82-pos.getY(i),phase=3.6*u-3.7*t+idx-v*2;
        pos.setZ(i,v*(.168+.124*sin(phase)+.046*sin(3*phase)+.023*sin(31*u+t*4)));
      }
      pos.needsUpdate=true;fabric.computeVertexNormals();
    };
  }
  // The depth discontinuity is evaluated after all troops are drawn. It
  // gives each figure an ink edge without outlining every armour triangle.
  function inkPass(field){
    const r=field.r;
    if(!r.capabilities.isWebGL2&&!r.extensions.has('WEBGL_depth_texture'))return;
    const paper=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    paper.depthTexture=new T.DepthTexture(1,1);
    const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene();
    const delta=new T.Vector2();
    // The front painting and the wraparound ridgeline are independent of
    // the combat resolution and share one camera, even in first person.
    function landscape(image){
      const map=new T.Texture(image);
      map.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy());
      if(image?.naturalWidth)map.needsUpdate=true;
      else image?.addEventListener('load',()=>{map.needsUpdate=true;field.dirty=true;},{once:true});
      return map;
    }
    const regional=W.surfaces.horizons;
    const sky=landscape(regional||W.surfaces.bastion||W.surfaces.dawn),ridge=landscape(W.surfaces.peaks||W.surfaces.ridge);
    const frame=new T.Matrix3(),lens=new T.Vector2();
    const mat=new T.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{region:{value:regional?field.region:-1},veil:{value:1},stock:{value:vec(1,1,1)},river:{value:0},action:{value:new T.Vector4()},strike:{value:new T.Vector2(.5,.56)},sky:{value:sky},ridge:{value:ridge},sunrise:{value:0},frame:{value:frame},lens:{value:lens},ink:{value:paper.texture},distanceMap:{value:paper.depthTexture},delta:{value:delta}},
      vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
      varying vec2 p;
      uniform sampler2D ink,distanceMap;
      uniform vec2 delta,lens;
      uniform mat3 frame;
      uniform sampler2D sky,ridge;
      uniform float sunrise,river,region,veil;
      uniform vec3 stock;
      uniform vec4 action;
      uniform vec2 strike;
      const vec3 K=vec3(.038,.041,.053);
      const vec3 paperWhite=vec3(.999,.998,.99);
      float invZ(vec2 uv){return 1.00262-texture2D(distanceMap,uv).x;}
      float grey(vec3 v){return dot(v,vec3(.27,.61,.12));}
      // The sky and the earth use the same lens as the horse and its shadow.
      float panorama(){
        vec3 ray=normalize(frame*vec3((p*2.-1.)*lens,-1.));
        float heading=atan(ray.z,ray.x),reverse=atan(-ray.z,-ray.x);
        float altitude=asin(clamp(ray.y,-1.,1.));
        vec2 gateUV=vec2(.502+heading/1.66,.283+altitude/.576);
        vec2 ridgeUV=vec2(.5+reverse/5.29,.218+altitude/1.22);
        vec2 farUV=vec2(.5+heading/2.63,.213+altitude/.92);
        float back=texture2D(ridge,ridgeUV,.12).r;
        float horizon=texture2D(sky,gateUV,.12).r;
        float mist=texture2D(ridge,farUV,.16).r;
        float front=1.-smoothstep(.59,.81,abs(heading));
        horizon=mix(horizon,mist,max(river,smoothstep(.352,.413,altitude)));
        float value=mix(back,horizon,front);
        vec2 zenith=vec2(.48,.80)+vec2(ray.z,-ray.x)*vec2(.108,.17)/max(.64,ray.y);
        value=mix(value,texture2D(ridge,zenith).r,smoothstep(.61,.83,altitude));
        if(region>=0.){
          // Each panorama spans half a turn. Mirror across its ends so the
          // camera can orbit continuously, without a seam at the rear.
          float u=.5+asin(sin(heading))*0.31831;
          float v=clamp(.28+altitude*1.45,.025,.972);
          vec2 atlasUV=vec2(u,(3.-region+v)*.25);
          float regionSky=texture2D(sky,atlasUV).r;
          float veil=smoothstep(.35,.49,altitude);
          value=mix(regionSky,.93,veil);
        }
        // A veil of valley mist separates the middle distance from the riders.
        value=mix(.958,value,.80*smoothstep(-.17,-.048,altitude));
        return value;
      }
      void main(){
        vec4 c=texture2D(ink,p);
        float d=invZ(p);
        // Stable ink width in screen space, including during camera motion.
        float nib=clamp(1./(delta.y*600.),1.,1.65);
        vec2 a=vec2(delta.x*nib,0.),b=vec2(0.,delta.y*nib);
        float e=invZ(p+a),w=invZ(p-a),s=invZ(p-b),n=invZ(p+b);
        float nearD=max(max(e,w),max(s,n)),farD=min(min(e,w),min(s,n));
        float exterior=smoothstep(.012,.060,(nearD-d)/d);
        float interior=smoothstep(.024,.092,(d-farD)/d);
        // Smooth high frequency texture detail on the same surface. Reject taps
        // across the silhouette to keep the weapon and the sky separate.
        vec4 al=texture2D(ink,p-a),ar=texture2D(ink,p+a);
        vec4 ad=texture2D(ink,p-b),au=texture2D(ink,p+b);
        vec4 weights=1.-smoothstep(vec4(.01),vec4(.052),abs(vec4(w,e,s,n)-d)/d);
        vec4 tone=(c*4.+al*weights.x+ar*weights.y+ad*weights.z+au*weights.w)
                  /(4.+dot(weights,vec4(1.)));
        vec3 col=sqrt(max(vec3(0.),tone.rgb/max(.004,tone.a)));
        float g=grey(col);
        float depth=1.-step(.99998,texture2D(distanceMap,p).r);
        float coverage=max(c.a,exterior);
        float crease=smoothstep(.11,.34,max(grey(al.rgb),grey(au.rgb))-grey(c.rgb));
        float sided=dot(vec4(1.)-weights,vec4(.25));
        float inkLine=max(exterior*(.54+.42*smoothstep(.03,.57,sided)),max(crease*.24,interior*.26));
        // Continuous light under soft-edged cel shading. The ground gets a
        // longer tonal ramp, without halftone dots or a screen-space hatch.
        float fold=.035+.13*smoothstep(.10,.225,g)+.19*smoothstep(.18,.315,g)
                    +.255*smoothstep(.28,.445,g)+.20*smoothstep(.41,.575,g)
                    +.18*smoothstep(.53,.715,g);
        float value=mix(smoothstep(.050,.765,g),fold,.63);
        value=mix(value,.036+.90*smoothstep(.02,.78,g),.71*(1.-depth));
        value=mix(value,.006,inkLine);
        vec3 paint=mix(K,paperWhite,clamp(value,0.,1.));
        // Keep the kingdom seals and tempered edges in spot ink.
        float chroma=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b));
        float silver=smoothstep(.03,.053,col.b-col.r)*smoothstep(.44,.68,g);
        float crest=smoothstep(.237,.36,chroma);
        paint=mix(paint,col,max(crest,silver)*(1.-.76*exterior));
        if(sunrise>.5){
          if(coverage<.999){
            float bg=panorama();
            paint=mix(vec3(bg),paint,coverage);
          }
          float haze=smoothstep(7.,24.,.3/max(d,.001))*depth;
          paint=mix(paint,vec3(.97),haze*.32*veil);
        }
        // Tapered speed lines converge at the real projected strike, with
        // open negative space around the opponent and the timing band.
        if(action.x>.01||action.y>.01){
          vec2 pos=(p-strike)*vec2(delta.y/delta.x,1.);
          float angle=atan(pos.y,pos.x)*32.47;
          float slot=floor(angle);
          float seed=fract(sin(slot*81.91)*2293.);
          float radius=length(pos);
          float perimeter=2.*max(abs(p.x-.5),abs(p.y-.5));
          float trail=clamp((perimeter-.58-.28*seed)*4.,0.,1.);
          float fx=abs(fract(angle)-.5);
          float lines=(1.-smoothstep(.017,.045+.12*trail,fx)) *trail;
          float opacity=(.25+seed*.65)*lines*action.x;
          float flash=action.y;
          float ray=smoothstep(.004,.021,radius)*(1.-smoothstep(.036,.046+.225*seed*seed,radius));
          float arc=(1.-smoothstep(.012,.087,fx))*ray*flash;
          paint=mix(paint,seed<.53?K:paperWhite,opacity);
          paint=mix(paint,vec3(1.),min(1.,1.42*arc+flash*(1.-smoothstep(.004,.065,radius))));
        }
        // Scenes may be printed on warmer stock.
        paint*=stock;
        float alpha=sunrise>.5?1.:coverage;
        gl_FragColor=vec4(clamp(paint,0.,1.)*alpha,alpha);
      }`
    });
    const quad=new T.PlaneGeometry(2,2);sc.add(new T.Mesh(quad,mat));
    field.ink={
      resize(){const {width:w,height:h}=r.domElement;paper.setSize(w,h);delta.set(1/w,1/h);},
      draw(){
        mat.uniforms.sunrise.value=sky.image?.naturalWidth&&ridge.image?.naturalWidth&&!field.high?1:0;
        const u=mat.uniforms,ar=field.roam;
        u.river.value=field.riverPlate?1:0;
        u.veil.value=field.veil??1;if(field.stock)u.stock.value.copy(field.stock);
        u.action.value.set(0,0,0,0);
        u.strike.value.set(.5,.56);
        if(!field.reduced&&ar?.p){
          const rush=ar.p.rush>0?ease(ar.p.run)*.77:0;
          const hit=sat(ar.flash/.31);
          const special=ar.p.motion?sin(PI*ar.p.motion/.58):0;
          u.action.value.set(max(rush,hit,special*.95),hit,0,0);
          if(hit&&ar.impact){
            const v=vec(ar.impact.x,ar.impact.y,ar.impact.z).project(field.cam);
            if(abs(v.z)<1)u.strike.value.set(.5+v.x*.5,.5+v.y*.5);
          }
        }else if(field.cineInk)u.action.value.copy(field.cineInk);
        frame.setFromMatrix4(field.cam.matrixWorld);
        const v=Math.tan(field.cam.fov*PI/360);
        lens.set(v*field.cam.aspect,v);
        r.setRenderTarget(paper);r.render(field.scene,field.cam);r.setRenderTarget(null);r.render(sc,cam);},
      dispose(){sky.dispose();ridge.dispose();paper.dispose();quad.dispose();mat.dispose();}
    };
  }
  function webgl(field,canvas,terrainKind) {
    const renderer=field.r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.outputEncoding=T.sRGBEncoding;
    const info=renderer.getContext(), dbg=info.getExtension('WEBGL_debug_renderer_info');
    field.soft=!!dbg && /swiftshader|llvmpipe|software/i.test(info.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
    const sc=field.scene=new T.Scene();
    sc.fog=new T.FogExp2(0xe2d6c7,.009);
    sc.add(new T.HemisphereLight(0xf1f4ff,0xa6a6ad,.60));
    const key=new T.DirectionalLight(0xffecd2,2.52);
    key.position.set(14,8.4,5.8);sc.add(key);field.key=key;
    // A narrow screen needs a clearer view past the crowd. That is separate
    // from how much the device can draw.
    field.compact=field.soft||innerWidth<800||navigator.deviceMemory<=4;
    const small=field.lean=field.soft||W.detail.level('battle')<2;
    renderer.shadowMap.enabled=!field.soft;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    key.castShadow=renderer.shadowMap.enabled;
    key.shadow.mapSize.setScalar(small?1024:2048);
    Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.25,far:40});
    key.shadow.normalBias=.032;key.shadow.bias=-.00054;key.shadow.camera.updateProjectionMatrix();
    const fill=new T.DirectionalLight(0xe0eaff,.61);
    fill.position.set(-5,8,-7);sc.add(fill);
    const atlas=surface(field,'kit');
    atlas.anisotropy=field.soft?1:Math.min(4,renderer.capabilities.getMaxAnisotropy());
    field.lit=new T.MeshPhongMaterial({vertexColors:true,map:atlas,specular:0x292829,shininess:37});
    // Keep the dry, folded linen matte while allowing the metal edges
    // to reflect a tight highlight from the setting sun.
    field.lit.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float pigment;varying float vPigment;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vPigment=pigment;');
      shader.fragmentShader='varying float vPigment;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
        float value=dot(outgoingLight,vec3(.26,.63,.11));
        float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        float skyEdge=edge*max(0., dot(normal, normalize(mat3(viewMatrix)*vec3(.82,.55,.33))));
        // Contour light picks up the edges of the folded silk and crests.
        float cut=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);
        float lampSide=dot(normal,normalize(mat3(viewMatrix)*vec3(-.44,.85,.37)));
        float plate=step(.50,vUv.y);
        float sheen=pow(max(0.,1.-abs(lampSide-.40)),18.)*plate;
        float light=.92*value+.042*smoothstep(.27,.39,lampSide)*smoothstep(.024,.15,value);
        outgoingLight=vec3(light+.67*skyEdge+.32*cut+.17*sheen);
        // Borders follow the simulated cloth, even as the rider banks.
        if(vPigment< -1.5) {
          vec2 st=(vUv-vec2(.006))/.488;
          float edgeDistance=min(min(st.x,1.-st.x),st.y);
          vec2 center=(st-vec2(.5,.49))*vec2(1.,1.29);
          float ring=length(center);
          float rotation=atan(center.y,center.x);
          float scroll=ring+.012*sin(rotation*9.)+.006*sin(rotation*18.);
          float curl=abs(scroll-.149);
          float border=abs(edgeDistance-.084);
          float signet=1.-smoothstep(.006,.015,curl);
          float stitch=1.-smoothstep(.003,.012,border);
          float thread=1.-smoothstep(.003,.011,abs(edgeDistance-.104));
          float knot=max(0.,1.-smoothstep(.006,.021,abs(abs(center.x)+abs(center.y)-.098)));
          outgoingLight*=1.-.89*max(max(signet,knot),max(stitch,thread));
        }
        if(vPigment>.5&&vPigment<3.5){
          outgoingLight=vPigment<1.5?vec3(.072,.772,.818):vPigment<2.5?vec3(1.,.56,.094):vec3(.96,.132,.061);
        }else if(vPigment>3.5){
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          float lamp=dot(ray,normalize(vec3(-.64,.69,.32)));
          float glint=pow(max(0.,1.-abs(lamp-.29)),8.);
          float shine=(vPigment>4.5?.44:.84)+.19*ray.y+.47*glint;
          outgoingLight=vec3(.843,.937,1.)*shine+vec3(.25*glint);
        }
        #include <output_fragment>`);

      // The horse has a short coat, not the broad folds of the saddle cloth.
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        'vec3 baseCoat=diffuseColor.rgb;\n#include <map_fragment>\n if(vPigment<-.5) diffuseColor.rgb=mix(baseCoat*.327,diffuseColor.rgb,.25); if(vPigment< -1.5)diffuseColor.rgb=baseCoat*.655;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <specularmap_fragment>',
        '#include <specularmap_fragment>\n specularStrength *= mix(.045,mix(.33,1.0,step(.5,vUv.x)),step(.5,max(vUv.x,vUv.y)));');
    };
    if(terrainKind!=='span')terrain(field,terrainKind);
    inkPass(field);
    const radial=texture(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'#fff');g.addColorStop(.47,'#ffffffaa');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const soft=(color,opacity,glow=false)=>new T.MeshBasicMaterial({map:radial,color,opacity,transparent:true,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending});
    field.shade=batch(sc,new T.PlaneGeometry(),soft(0x151226,field.soft?.32:.26),110);
    field.contact=batch(sc,new T.PlaneGeometry(),soft(0x050303,.95),110);
    field.grass=[0x484842,0x92907a,0xb9b69f].map(color=>batch(sc,new T.ConeGeometry(1,1,4),new T.MeshLambertMaterial({color}),400));
    field.signal=batch(sc,new T.OctahedronGeometry(.2),new T.MeshBasicMaterial({color:0x60e1ed}),2);
    field.dust=batch(sc,new T.PlaneGeometry(),soft(0xffeed9,.29),150);
    field.landing=batch(sc,new T.SphereGeometry(1,6,3),new T.MeshBasicMaterial({color:0xffcf59}),19);
    field.spark=batch(sc,new T.SphereGeometry(1,5,3),new T.MeshBasicMaterial({color:0xf1faff}),155);
    field.flame=batch(sc,new T.PlaneGeometry(),soft(0xff3204,.68,true),180);
    field.smoke=batch(sc,new T.PlaneGeometry(),soft(0x271d18,.27),120);
    field.arrow=batch(sc,equipment(({tube,box})=>{
      tube(CLOTH,0x48342b,0,0,0,.011,.012,.87,5);
      tube(METAL,0xecfcff,0,.47,0,0,.043,.196,5);
      box(CLOTH,0xf0ece2,0,-.291,0,.106,.179,.008);
      box(CLOTH,0xf2e7d1,0,-.291,0,.008,.179,.106);
      tube(METAL,trim,0,.345,0,.018,.018,.044,5);
    }),field.lit,100);
    field.feathers=field.armies.map(a=>pigment[a.f.id]||trim).map(col=>batch(sc,equipment(({box})=>{
      box(CLOTH,col,0,-.308,0,.053,.162,.053);
      box(CLOTH,col,0,-.308,0,.015,.128,.114);
    }),field.lit,50));
    field.traces=batch(sc,new T.CylinderGeometry(.018,.001,1,4),new T.MeshBasicMaterial({color:0xfff9ec,transparent:true,depthWrite:false,opacity:.84}),70);
    for(const m of field.feathers)for(let j=0;j<50;j++)m.setColorAt(j,new T.Color(0xffffff));
    for(let j=0;j<100;j++)field.arrow.setColorAt(j,new T.Color(0xffffff));
    for(const army of field.armies){
      army.lit=field.lit;army.flag=flagTexture(army.f);
      army.banners=[0,1,2].map(i=>banner(sc,army,i));
      army.mesh={};
      for(const [name,geo] of Object.entries(sculpture(army.f,small))){
        const m=army.mesh[name]=batch(sc,geo,field.lit,106);
        m.castShadow=!small;m.receiveShadow=!small;
        // Slight wear and dye variation, consistent across a soldier's joints.
        for(let j=0;j<106;j++)m.setColorAt(j,new T.Color().setScalar(.6+rand(j+36)*.61));
      }
    }
    field.instances=sc.children.filter(o=>o.isInstancedMesh);
    field.mounts=(army,white)=>{
      if(army.white===white)return;
      if(army.mesh.mount?.skins){
        for(const {mesh} of army.mesh.mount.skins){
          sc.remove(mesh);mesh.geometry.dispose();mesh.dispose?.();
          field.instances.splice(field.instances.indexOf(mesh),1);
        }
        army.mesh.mount.skins=[];
      }
      army.white=white;
      for(const [name,geo] of Object.entries(mountKit(army.f,white))){
        const old=army.mesh[name];
        if(old){old.geometry.dispose();old.geometry=geo;continue;}
        const m=army.mesh[name]=batch(sc,geo,field.lit,name==='bow'||name==='quiver'?50:4);
        m.castShadow=true;m.receiveShadow=true;field.instances.push(m);
        // The armour shader also multiplies the instance tint on mounted equipment.
        for(let j=0;j<m.instanceMatrix.count;j++)m.setColorAt(j,new T.Color(0xffffff));
      }
    };
    if(terrainKind==='span')W.bridgeStage(field,{equipment,pose,put,rider,rand,vec,texture,batch,CLOTH,METAL,PLATE,black,trim,iron});
  }

  // Hold changes the line of contact. The outer files break around the
  // enemy and turn inwards for a flank. The centre closes after the wings.
  function advance(army,opponent,state,t,dt) {
    const a=army.side, tactic=army.tactic, other=opponent.tactic;
    const advance=state.live?1:0, duel=state.duel;
    const line=.84*(orderBias[tactic]-orderBias[other]);
    const defeated=state.winner && state.winner!==a;
    const front=army.front=mix(army.front??3.35,defeated?7.8:state.winner?-.32:advance?.99-line:3.35,1-Math.exp(-dt*2));
    const alive=max(0,Math.ceil(army.size*army.remaining/army.n-.00001));
    const files=new Map();
    for(const u of army.units){
      const {lane,id,phase}=u;u.concealed=false;
      u.flinch=max(0,(u.flinch||0)-dt*2.8);
      if(u.priority>=alive){
        // Disengage and run behind the lines. Nobody falls or shows injuries.
        u.alive=false;u.attack=u.brace=0;
        u.down=min(1,u.down+dt*.37);u.run=1;u.stride+=dt*12;
        u.yaw=mix(u.yaw,-a*PI/2,min(1,dt*8));u.x-=a*dt*6.2;u.z-=dt*.8;
        continue;
      }
      if(!u.alive){u.alive=true;u.down=0;u.x=-a*9;}
      const rank=files.get(lane)||0; files.set(lane,rank+1);
      const wide=abs(lane+.5)>=2.5;
      const feint=state.lure&&a>0&&!state.winner,pursue=state.lure&&a<0&&tactic==='charge'&&advance;
      const spring=feint&&state.lure>.56&&other==='charge';
      const wing=!u.archer && !state.winner && ((tactic==='flank'&&!feint)||spring)&&wide;
      if(duel){
        if(duel.arena?.ring){
          duel.arena.ring(u,a,army.units.length,army.units.indexOf(u),t);u.waiting=true;continue;
        }
        if(duel.arena){
          const posts=duel.arena.cover.filter(o=>o.kind==='guard'&&o.side===(a>0?0:1));
          const at=army.units.indexOf(u),post=posts[at],n=at-posts.length;
          u.x=post?post.x:-a*(11.8+Math.floor(n/14)*1.08+.14*rand(id));
          u.z=post?post.z:(n%14-6.5)*1.43+.25*rand(id+13);
          u.yaw=a*PI/2+.47*u.stance;u.run=u.attack=0;u.brace=post?.8:0;u.waiting=true;continue;
        }
        if(duel.pov&&a<0){
          u.x=7.6+rank*1.21+.32*rand(id+1);u.z=(lane+1.4)*1.21;
          u.yaw=-PI/2;u.run=u.brace=u.attack=0;u.waiting=true;continue;
        }
        u.x=-a*(1.65+rank*1.04+(lane+6)*.58);
        u.z=-4.38-(lane+6)*.35-rank*1.06;
        u.yaw=a*.44;u.run=u.brace=u.attack=0;u.waiting=true;
        continue;
      }
      if(u.waiting){
        u.x=-a*(3.3+rank*1.36+rand(id+12)*.59);
        u.z=lane*1.23+rand(id+13)*.44;u.yaw=a*PI/2;u.waiting=false;
      }
      const col=lane+.5, span=abs(col), wall=tactic==='hold', point=tactic==='charge';
      const folding=feint&&wide&&!spring;
      const shift=wing?Math.sign(col)*(advance?1.46:.94):folding?Math.sign(col)*2.18:0;
      const baseZ=col*(wall?.91:point?.99:1.28);
      // Peel off first. After the point passes the files, turn inward
      // behind it instead of running farther out along the old flank.
      const closeIn=spring?ease((state.lure-.59)/.31):0;
      const z=spring?Math.sign(col)*mix(5.6+(span-2.5)*1.14,1.74+(span-2.5)*.86,closeIn):folding?Math.sign(col)*(5.6+(span-2.5)*1.14):baseZ+shift+(advance?.079*sin(t*2+phase):0);
      const setback=point?(span-.5)*(advance?.51:.7):wall?0:.43*(4.5-span);
      const pull=folding?2.9:feint&&!wide?-1.35+3.6*ease(state.lure/.35):
        pursue?-2.72*ease((state.lure-.18)/.36):0;
      const depth=(u.archer?max(rank,2):rank)*(wall?.89:1.14)+setback+pull+.12*rand(id+12);
      const flank=wing&&advance ? min(other==='flank'?.09:spring?3.1:2.23,abs(u.z-baseZ)*1.54) : 0;
      const clash=(!folding && !u.archer && advance && !state.winner && (rank===0 || (rank===1 && wing)));
      const thrust=clash?Math.pow(max(0,sin(t*5.1*u.pace+phase)),3):0;
      const tx=spring&&!u.archer?.72-rank*.91-(span-2.5)*.68:folding?-3.8-rank*1.08-.39*rand(id+48):-a*(front+depth-flank-.24*thrust+(advance?.27*sin(t*3.5+phase):0));
      const dx=tx-u.x,dz=z-u.z;
      const step=min(1,dt*(tactic==='charge'?3.01:2.57),dt*4.7/(Math.hypot(dx,dz)||1));
      u.x+=dx*step;u.z+=dz*step;
      u.concealed=!!(folding&&abs(u.z)>5.11&&u.x<-3.13&&u.x>-9.5);
      u.run=mix(u.run,sat(Math.hypot(dx,dz)*1.7)+(clash?.14:0),min(1,dt*8));
      u.stride+=dt*(3+8.8*u.run)*u.pace;
      const turn=spring?Math.sign(col)*1.57*closeIn:wing && other!=='flank'?Math.sign(lane)*a*.89:0;
      u.yaw=mix(u.yaw,a*PI/2+turn+(defeated?PI:0)+.095*sin(t+phase),min(1,dt*6));
      u.brace=mix(u.brace,wall||folding?1:0,min(1,dt*6));
      u.attack=clash?.64+.36*thrust:advance?.26+.2*sin(phase+t*2.7):0;
    }
  }
  function effects(field,state,t){
    const {dust,spark,flame,arrow,smoke}=field;
    for(let i=0;i<16;i++){
      const k=(t*.24+rand(i))%1;
      put(dust,null,rand(i+9)*26-13+k*4,.34+k*.7,-8-rand(i+27)*6,0,0,0,7,1.6,1);
    }
    for(const shot of state.shots||[]){
      const army=field.armies[shot.index],rev=army.side;
      for(let j=0;j<23;j++){
        const u=(shot.age-.31*rand(j+27))/1.24;
        if(u<0||u>1)continue;
        const target=field.armies[1-shot.index].units[(j*7+1)%19];
        const hit=j%4===0&&target?.alive&&!target.archer;
        const origin=shot.open?6.7:3.88;
        const range=hit?origin+target.x*rev:(shot.open?11:6.5)+(rand(j+109)-.5)*2.25;
        const x=rev*(range*u-origin),z=hit?target.z:rand(j+86)*11-7.21;
        const rise=hit?1.07*target.tall-1.52:-1.52;
        const apex=8+rand(j+41)*5.8,y=1.52+rise*u+apex*u*(1-u);
        const theta=-rev*Math.atan2(range,apex*(1-2*u)+rise);
        if(hit&&u>.954){
          target.flinch=1;
          if(!field.reduced)for(let k=0;k<4;k++)put(spark,null,target.x+.13*cos(k*2),y+.08*sin(k*2),z,0,0,k*.77,.014,.113,.012);
        }
        put(arrow,null,x,y,z,0,0,theta,1.28,1,1.28);
        put(field.feathers[shot.index],null,x,y,z,0,0,theta,1.28,1,1.28);
        if(field.chapter&&!field.reduced){
          const tail=.87+.23*rand(j+311);
          put(field.traces,null,x+sin(theta)*tail,y-cos(theta)*tail,z,0,0,theta,1,tail*1.19,1);
        }
      }
    }
    if(!state.live)return;
    const mid=(field.armies[1].front-field.armies[0].front)/2;
    if(state.live&&!field.reduced)for(let i=0;i<17;i++){
      const u=(t*.53+rand(i+22))%1;
      put(dust,null,mid+sin(i*23)+u*.74,.24+u*.64,rand(i)*10-7,0,0,0,2.1,1.12*sin(PI*u),1);
    }
    for(let i=0;i<12;i++){
      const q=(t*1.43+rand(i+50))%1, x=mid+.7*sin(i*4),z=(i%8-4)*1.35;
      if(state.duel && i%8!==4)continue;
      if(q>.44 || state.winner || field.armies[0].front+field.armies[1].front>3.1 && !state.duel)continue;
      for(let k=0;k<6;k++){
        const p=i*6+k,dx=(rand(p)-.5)*5;
        put(spark,null,x+dx*q,1.3+q*(rand(p+45)*3-5*q),z+q*sin(p),0,0,-dx*.46,.019,.112*(1-q*2),.018);
      }
    }
    field.armies.forEach((a,index)=>{
      if(a.tactic!=='fire'||!state.live||state.winner)return;
      for(let i=0;i<17;i++){
        const q=(t*.72+rand(i+3))%1, u=min(1,q*1.31);
        const span=7.9+rand(i+77)*2.8;
        const x=a.side*(span*u-5.5),z=(rand(i+92)-.62)*11+index*.12;
        const y=1.55*(1-u)+11*u*(1-u);
        if(u<1){
          // The head and ember follow the tangent of the ballistic arc.
          const angle=-a.side*Math.atan2(span,9.45-22*u);
          const dx=-sin(angle),dy=cos(angle);
          put(arrow,null,x-dx*.36,y-dy*.36,z,0,0,angle);
          put(flame,null,x-dx*.1,y-dy*.1,z,0,0,angle,.17,.55,1);
          put(spark,null,x,y,z,0,0,angle,.021,.095,.021);
          for(let j=1;j<4;j++){
            const lag=j*.16;
            put(smoke,null,x-dx*lag,y-dy*lag+lag*.12,z,0,0,angle,.1+lag*.32,.31,1);
          }
        }else{
          for(let j=0;j<4;j++){
            const f=rand(i*4+j),flicker=sin(i*7+t*(14+j)+j);
            put(flame,null,x+.33*(f-.5),.17+.13*f,z+.09*j,0,0,.24*flicker,.24+.1*f,.5+.27*flicker+.36*f,1);
          }
          put(smoke,null,x+.18,.73,z,0,0,-.24,1.06,1.8,1);
        }
      }
    });
  }
  function glint(f,body,x,y,z,pitch,yaw,t,cut){
    if(f.reduced)return;
    const shine=.5+.5*cos(4*t),intensity=max(cut,shine**12);
    if(intensity<.22)return;
    const tip=vec(0,0,2.15);
    tip.applyEuler(new T.Euler(pitch,yaw,0,'YXZ')).add(vec(x,y,z)).applyMatrix4(body);
    for(const a of [-.8,.77])put(f.spark,null,tip.x,tip.y,tip.z,0,.82,a,.014,.147*intensity,.014);
  }
  function occludes(cam,p,u,r){
    const dx=cam.x-p.x,dz=cam.z-p.z,len=dx*dx+dz*dz;
    if(len<.03)return false;
    const f=((u.x-p.x)*dx+(u.z-p.z)*dz)/len;
    return f>.03&&f<1.16&&Math.hypot(p.x+dx*f-u.x,p.z+dz*f-u.z)<r;
  }
  function freeCamera(field,arena){
    const {p,q,yaw,pitch}=arena,cam=field.cam;
    const w=cam.aspect<1,front=field.pov,h=p.mounted?2.51:1.69;
    const distance=Math.hypot(p.x-q.x,p.z-q.z),close=ease((5.7-distance)/3.55);
    const focus=field.reduced?0:arena.bind?.37*ease(arena.bind.t/.33):sin(PI*sat((arena.slow||0)/.91));
    const hero=vault(p,field.reduced),foe=vault(q,field.reduced);
    const vaultHeight=hero?.y||0,lift=max(vaultHeight,(foe?.y||0)*.58);
    const chase=arena.guided&&!front?1.-close:0;
    const d=front?-.05:((p.mounted?(w?3.92:4.25):(w?3.12:3.39))+.71*chase-.21*close-1.02*focus+lift*1.44)/field.zoom;
    const off=front?(p.mounted?.33:.14):w?1.12+.86*close+.69*focus:1.31+1.22*close+1.05*focus-.42*chase;
    const dx=cos(yaw),dz=sin(yaw);
    const bump=field.reduced?0:p.mounted&&p.ride?
      -.005*cos(p.ride.beat-2.35)*p.ride.run+.023*p.ride.leap:.035*sin(p.step*2)*p.run;
    const height=front?h+bump+vaultHeight*.7:h+lift*.52+(p.mounted?-.08:.24)+(pitch-.19)*d+.2*close-.30*focus-.13*chase;
    const x=p.x-d*dx-off*dz,z=p.z-d*dz+off*dx;
    cam.position.set(x,height,z);
    const strike=arena.flash>0&& !field.reduced?sin((.31-arena.flash)*49)*.009*arena.flash/.31:0;
    const tilt=front?pitch-.092+.17*vaultHeight-.1*lift-(p.mounted?0:.13*close):pitch-(p.mounted?.075:.083)+.04*close-.083*focus+strike-.047*chase-.10*lift;
    const look=yaw-Math.atan2(off,max(1,d+distance*(front?1:.49)))+strike;
    cam.lookAt(x+cos(look),height-Math.tan(tilt),z+sin(look));
    if(front&&!field.reduced){
      const bank=sin(PI*p.dodge/.42)*(p.dashSide||0);
      cam.rotateZ(-.054*bank+.009*sin((arena.flash||0)*32)*(arena.flash||0)/.31);
    }
    if(hero){
      const angle=Math.atan2(q.z-p.z,q.x-p.x)-(w?.67:1.17)-hero.t*.36;
      const pull=w?max(5.3,3.36/max(.4,cam.aspect)):5.95;
      const cx=mix(p.x,q.x,.37),cz=mix(p.z,q.z,.37),high=p.mounted?2.09:1.6;
      cam.position.set(cx-pull*cos(angle),high-.43+.38*hero.high,cz-pull*sin(angle));
      cam.lookAt(cx,high+.36*hero.high,cz);
    }
    // Foreground obstacles can pass between a chase camera and the rider.
    // Hide just that object while it would obscure the controlled body.
    field.camp?.children.forEach(mesh=>{
      const o=mesh.userData.obstacle;
      if(o){
        const nearRock=o.kind==='rocks'&&Math.hypot(cam.position.x-o.x,cam.position.z-o.z)<3.48;
        mesh.visible=!(hero&&Math.hypot(o.x-p.x,o.z-p.z)<6)&&!nearRock&&!occludes(cam.position,p,o,o.r+.11);
      }
    });
  }
  function targetCue(field,arena){
    const el=document.getElementById('rivalCue');
    if(!el)return;
    const {x,z,wind}=arena.q;
    const uv=vec(x,2.95+(vault(arena.q,field.reduced)?.y||0),z).project(field.cam);
    const away=uv.z>1||uv.z< -1;
    const edge=away||abs(uv.x)>.96;
    const pos=edge?(away?-Math.sign(uv.x):Math.sign(uv.x))*.9:uv.x;
    el.style.left=(50+pos*50)+'%';
    el.style.top=(edge?48:min(84,max(11,50-uv.y*50)))+'%';
    el.style.setProperty('--indicator',edge?(pos>0?'-90deg':'90deg'):'0deg');
    el.className=wind?'danger':'';
    if(wind)el.style.setProperty('--ring',(25+min(1,max(0,(wind-(arena.c.b.plan==='pass'?.73:.61))/.64))*40)+'px');
    el.hidden=!!arena.hide||arena.finished||!!arena.slow||!!arena.bind;
  }
  function makeCamp(field,arena){
    const group=field.camp=new T.Group();field.scene.add(group);
    const beam=0x673d22,edge=0xab7841,bark=0x57331c;
    const shapes={};
    // Match each collision radius with an independent physical object.
    shapes.cart=equipment(({tube,add,box,ball})=>{
      for(let i=-2;i<=2;i++)box(CLOTH,beam,i*.215,.64,0,.205,.131,2.29);
      for(const a of [-1,1]){
        const x=a*.656;
        add(new T.TorusGeometry(.575,.061,6,24),CLOTH,bark,x,.632,.06,0,PI/2);
        add(new T.TorusGeometry(.62,.022,5,24),METAL,0x393333,x,.632,.06,0,PI/2);
        for(let k=0;k<6;k++)box(CLOTH,edge,x,.632,.06,.048,1.14,.042,k*PI/6);
        tube(METAL,trim,x,.632,.06,.108,.106,.308,8,0,0,PI/2);
        for(const z of [-1,.12,1])box(CLOTH,bark,a*.542,.99,z,.096,.92,.074);
        for(let k=0;k<3;k++)box(CLOTH,edge,a*.48,.76+k*.184,0,.074,.171,2.26);
        box(CLOTH,bark,a*.39,.585,1.35,.069,.077,1.02,-.11);
      }
      for(let k=0;k<3;k++)for(let i=0;i<3;i++){
        const x=.041*sin(k*22+i);
        ball(CLOTH,k===2?0xcda66a:0xb18c5f,x,1.16+.245*k,(i-1)*.667,.509,.234,.413,.074*i,.11*k);
        tube(CLOTH,bark,x,1.16+.245*k,(i-1)*.667,.244,.245,.044,9,0,0,PI/2);
      }
    });
    shapes.rocks=equipment(({add})=>{
      for(let j=0;j<7;j++){
        const r=j?.69:1;
        add(new T.DodecahedronGeometry(r,1).scale(1,j?.84:1.36,.94),CLOTH,j%2?0x5f5a50:0x716553,
          j?sin(j*2)*.86:0,j?.27:.75,j?cos(j*2)*.86:0,.33*j,.6*j);
      }
    });
    shapes.boxes=equipment(({box})=>{
      for(const [x,y,z] of [[0,.535,-.55],[0,.535,.55],[0,1.59,.04]]){
        box(CLOTH,beam,x,y,z,1.23,1.039,1.034);
        for(const a of [-1,1]){
          for(const b of [-1,1]){
            box(CLOTH,edge,x+.63*a,y+.427*b,z,.06,.128,1.074);
            box(METAL,iron,x+.498*a,y,z+.532*b,.084,1.05,.058);
          }
          box(CLOTH,edge,x+.639*a,y,z,.069,1.11,.114,.84);
          box(CLOTH,edge,x,y,z+.53*a,1.37,.12,.044,0,0,.64);
        }
      }
    });
    for(const o of arena.cover){
      if(o.kind==='guard')continue;
      const m=new T.Mesh(shapes[o.kind],field.lit);
      m.userData.obstacle=o;m.position.set(o.x,0,o.z);m.rotation.y=o.yaw;
      m.castShadow=m.receiveShadow=true;group.add(m);
    }
    const palisade=equipment(({tube,box})=>{
      for(const a of [-1,1]){
        for(let k=0;k<79;k++){
          const x=.35*k-13.65,h=1.55+.54*rand(k);
          tube(CLOTH,bark,x,h*.5,a*12,.125,.164,h,6,.16*a);
          tube(CLOTH,edge,x,h,a*(12+.156),0,.126,.37,6,.16*a);
        }
        for(const y of [.44,1.24])box(CLOTH,beam,0,y,a*11.8,27.9,.145,.16);
      }
    });
    group.add(new T.Mesh(palisade,field.lit));
  }
  // A distant formation is drawn in three batches, regardless of army size.
  // Close fighters still use the fully articulated rig.
  function muster(field){
    const group=new T.Group();field.scene.add(group);field.muster=group;
    const vertex=[],paint=[];
    function tri(a,b,c,tone){
      vertex.push(...a,...b,...c);
      for(let n=0;n<3;n++)paint.push(tone,tone*.99,tone*.95);
    }
    function band(y,r,Y,R,light,count=5,dx=0,dz=0){
      const pt=(a,h,s)=>[dx+cos(a)*s,h,dz+sin(a)*s];
      for(let i=0;i<count;i++){
        const a=i*PI*2/count,b=(i+1)*PI*2/count,shade=light*(.68+.32*sin(a+1.24));
        const A=pt(a,y,r),B=pt(b,y,r),C=pt(b,Y,R),D=pt(a,Y,R);
        tri(A,B,C,shade);if(R)tri(A,C,D,shade);
      }
    }
    band(.02,.32,.94,.195,.19);
    band(.84,.26,1.29,.344,.34);
    band(1.29,.344,1.44,.17,.62);
    band(1.41,.152,1.66,.15,.65);
    band(1.61,.23,1.76,.17,.15);
    band(1.76,.17,1.92,0,.39);
    band(.07,.026,2.74,.018,.18,3,.18,.31);
    band(2.68,.058,3.05,0,.86,3,.18,.31);
    const model=new T.BufferGeometry();
    model.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
    model.setAttribute('color',new T.Float32BufferAttribute(paint,3));
    const tunic=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    const staff=new T.CylinderGeometry(.042,.05,5.02,4),wood=new T.MeshBasicMaterial({color:0x393331});
    const cloth=new T.PlaneGeometry(1.36,2.25,5,3);
    const loc=cloth.attributes.position;
    for(let i=0;i<loc.count;i++)loc.setZ(i,.16*sin(loc.getX(i)*5+loc.getY(i)*.8));
    const dummy=new T.Object3D();
    const put=(m,i,x,y,z,a,k=1)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.setScalar(k);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
    };
    for(const army of field.armies){
      const ranks=min(field.soft?2:23,5+Math.ceil(army.n*1.85)),files=64;
      const mass=new T.InstancedMesh(model,tunic,ranks*files);
      const posts=[],a=army.side;
      for(let i=0;i<ranks;i++)for(let j=0;j<files;j++){
        const id=i*files+j,block=Math.floor(j/8),seed=433+id+a*174;
        const z=(j-31.5)*.86+(block-3.5)*1.45+rand(seed)*.28;
        const x=-a*(14.2+i*1.06+Math.floor(i/6)*.68+rand(seed+55)*.18);
        put(mass,id,x,0,z,a>0?0:PI,.83+rand(seed+37)*.22);
        mass.setColorAt(id,new T.Color().setScalar(.5+rand(seed+9)*.56));
        if(j%8===3&&i%6===0)posts.push([x-.34*a,z,.88+rand(seed+92)*.32]);
      }
      const poles=new T.InstancedMesh(staff,wood,posts.length);
      const flags=new T.InstancedMesh(cloth,new T.MeshBasicMaterial({map:army.flag,alphaTest:.38,side:T.DoubleSide}),posts.length);
      posts.forEach(([x,z,k],i)=>{
        put(poles,i,x,2.49*k,z,0,k);
        put(flags,i,x-.25*a*k,3.85*k,z+.62*k,a*1.2,k);
      });
      for(const obj of [mass,poles,flags]){obj.frustumCulled=false;group.add(obj);}
      army.mass=mass;army.massCount=ranks*files;
    }
  }
  function entrance(cam,ar){
    const {phase,t}=ar.intro,narrow=cam.aspect<1;
    if(!phase){
      if(narrow)cam.position.set(-34+t*4,21-t*2,12-t*1.5);
      else cam.position.set(-10+t*5,18-t*2,33-t*3);
      cam.lookAt(0,.6,0);
    }else{
      const a=phase===1?1:-1,u=phase===1?ar.p:ar.q,v=t-(phase===1?2.3:5.02);
      const easeIn=ease(v/2.48),d=narrow?1.36:1.06;
      // Start low and in front. Rise to the rider as the horse checks speed.
      cam.position.set(u.x+a*(1.12+1.11*easeIn)*d,1.05+easeIn*.84,u.z+(4.65-2.63*easeIn)*d);
      cam.lookAt(u.x+a*.24,1.23+.78*easeIn,u.z);
    }
  }
  class Field {
    constructor(host,factions,strengths,kind,city){
      const port=['wu','kuaiji','nanhai','jiaozhi','beihai'].includes(city?.id);
      this.region=kind==='river'||port||kind==='span'?1:city?.y>597?3:kind==='mountain'?0:kind==='hills'?3:2;
      this.host=host;this.canvas=document.createElement('canvas');
      this.armies=factions.map((f,i)=>formation(f,strengths[i],i?-1:1));
      this.cam=new T.PerspectiveCamera(32,1,.3,115);
      this.orbit=0;this.zoom=1;this.high=false;this.t=0;
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      try{webgl(this,this.canvas,kind);}
      catch(err){console.warn('Falling back to projected field',err);this.fallback();}
      host.append(this.canvas);
      this.canvas.addEventListener('webglcontextlost',e=>{if(this.r){e.preventDefault();this.fallback();this.resize();}});
      this.controls();
      this.resize();
    }
    reinforce(index,strength){
      const a=this.armies[index],reinforced=formation(a.f,strength,a.side);
      const old=a.units.length;
      for(const u of reinforced.units.slice(old)){u.x-=a.side*4.8;a.units.push(u);}
      a.n=strength;a.size=a.units.length;
      a.units.forEach((u,i)=>{u.priority=reinforced.units[i].priority;u.archer=reinforced.units[i].archer;});
    }
    controls(){
      const host=this.host;
      let drag=null;
      const cancel=()=>{if(drag)clearTimeout(drag.timer);drag=null;};
      host.oncontextmenu=e=>{if(this.pov)e.preventDefault();};
      host.onpointerdown=e=>{
        if(e.target!==this.canvas||!e.isPrimary)return;
        host.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,orbit:this.orbit,zoom:this.zoom,pov:this.pov};
        if(drag.pov)drag.timer=setTimeout(()=>{
          if(drag&&drag.pov&&!drag.done){drag.done=true;this.onGesture?.('parry');}
        },245);
      };
      host.onpointermove=e=>{
        if(!drag)return;
        if(drag.pov){
          if(!drag.done&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>25){
            drag.done=true;this.onGesture?.('feint');
          }
          return;
        }
        this.orbit=max(-1.2,min(1.2,drag.orbit+(e.clientX-drag.x)*.005));
        this.zoom=max(.72,min(1.55,drag.zoom+(e.clientY-drag.y)*.003));
        this.dirty=true;
      };
      host.onpointerup=e=>{
        if(!e.isPrimary)return;
        if(drag?.pov&&!drag.done)this.onGesture?.('thrust');
        cancel();
      };
      host.onpointercancel=host.onlostpointercapture=cancel;
      this.endGesture=cancel;
      host.onwheel=e=>{
        e.preventDefault();this.zoom=min(1.55,max(.72,this.zoom*Math.exp(-e.deltaY*.001)));this.dirty=true;
      };
    }
    fallback(){
      this.release();
      const fresh=document.createElement('canvas');this.canvas.replaceWith(fresh);this.canvas=fresh;
      this.host.classList.add('projected');this.ctx=fresh.getContext('2d');this.soft=true;
    }
    resize(){
      const w=this.w=max(1,this.host.clientWidth),h=this.h=max(1,this.host.clientHeight);
      const ratio=this.soft&&this.r?min(1,sqrt(195000/(w*h))):W.detail.ratio('battle',w,h);
      this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
      if(this.r){this.r.setPixelRatio(ratio);this.r.setSize(w,h,false);this.ink?.resize();}
      else{this.canvas.width=w*ratio;this.canvas.height=h*ratio;this.ctx.scale(ratio,ratio);}
      this.dirty=true;
    }
    // Called with the length of every moving frame.
    timed(ms){
      if(this.soft||!this.r)return;
      if((this.pace??=W.detail.watch('battle'))(ms)>=0)return;
      if(!W.detail.level('battle'))for(const m of this.instances)m.castShadow=false;
      this.resize();
    }
    update(state,dt){
      this.t+=dt;const t=this.t;
      if(state.open)return state.open.draw(this,dt);
      const focus=this.high||state.duel?1:state.live?1.14:1;
      this.magnification=mix(this.magnification||1,focus,1-Math.exp(-dt*2.5));
      const aspect=this.cam.aspect;
      const duel=state.duel;
      const arena=duel?.arena;
      // Cut to the whole figure for a technique, then give the same camera back.
      const prev=this.pov;
      this.pov=!!duel?.pov&&!arena?.intro&&!vault(arena?.p,this.reduced);
      if(arena&&prev!==this.pov&&arena.p.points)arena.p.points.length=0;
      const pulse=arena&&!this.reduced?(arena.p.rush?5:arena.slow?-4:0):0;
      this.chargeLens=mix(this.chargeLens||0,pulse,1-Math.exp(-dt*10));
      const fov=arena?(aspect<1?(this.pov?68:60):this.pov?56:49)+this.chargeLens:this.chapter&&!duel?(aspect<1?59:38):this.pov&&this.r?(aspect<1?65:46):32;
      if(this.cam.fov!==fov){this.cam.fov=fov;this.cam.updateProjectionMatrix();}
      const yaw=this.orbit+(this.reduced?0:duel?.065*sin(t*.8)-.065:.155*sin(t*.43+.34));
      const dist=duel?(this.high?10.6:6.63)*max(1,1.72/max(.66,aspect))/this.zoom:
        (this.high?23:14.4)*max(1,1.34/max(.86,aspect))/this.zoom/this.magnification;
      const pitch=this.high?.79:duel?.088:(aspect<1.55?.162:.131);
      const target=duel?1.34:1.43;
      this.cam.position.set(sin(yaw)*dist*cos(pitch),target+sin(pitch)*dist,cos(yaw)*dist*cos(pitch));
      this.cam.lookAt(0,target,0);
      if(arena?.film&&!arena.intro)arena.film(this.cam,this,dt);
      else if(arena)freeCamera(this,arena);
      else if(this.chapter&&!duel){
        // Look down the flight of the arrows from just behind the rear rank.
        const a=(this.high?0:-.145)+this.orbit,d=(this.high?(aspect>2.1?26:22):13.8)*max(1,1.13/max(.70,aspect))/this.zoom;
        const h=this.high?1.095:.345;
        const x=this.high?-1.3:-1.67,z=this.high?0:-1.63;
        this.cam.position.set(x-d*cos(a)*cos(h),1.17+d*sin(h),z-d*sin(a)*cos(h));
        this.cam.lookAt(x,1.17,z);
      }
      if(arena?.film&&!arena.intro&&this.cam.fov!==arena.lens){this.cam.fov=arena.lens;this.cam.updateProjectionMatrix();}
      if(arena?.intro)entrance(this.cam,arena);
      this.cam.updateMatrixWorld();
      this.riverPlate=!!arena?.escort;
      if(arena)targetCue(this,arena);
      this.armies.forEach((army,i)=>{
        army.tactic=state.orders[i];army.remaining=state.strength[i];
      });
      this.armies.forEach((army,i)=>advance(army,this.armies[1-i],state,t,dt));
      if((this.soft||this.commandMap)&&this.high&&!duel)return this.ranks(state);
      if(this.scroll){this.scroll.style.display='none';this.canvas.style.display='block';}
      if(!this.r)return this.projected(state);
      if((arena?.guided||this.chapter&&!duel)&&this.r&&!this.muster)muster(this);
      if(this.muster){
        this.muster.visible=!!arena||this.chapter;
        for(const army of this.armies)army.mass.count=Math.ceil(army.massCount*min(1,max(0,army.remaining/army.n)));
      }
      // From overhead the entire viewport is ground, with no distant horizon.
      const coverage=this.high;
      if(coverage!==this.coverage){
        const c=this.ground.geometry.attributes.color;
        const p=this.ground.geometry.attributes.position;
        for(let i=0;i<p.count;i++)c.setW(i,coverage?1:1-ease((Math.hypot(p.getX(i),p.getY(i))-37)/16));
        c.needsUpdate=true;this.coverage=coverage;
      }
      for(const m of this.instances)m.count=0;
      // Two permanent stands of reeds shelter the wings. A blue diamond is
      // visible to the commander while their own soldiers are concealed.
      if(!duel)for(const side of [-1,1]){
        for(let j=0;j<53;j++){
          const k=j+(side+1)*88;
          const x=-3.35-5.4*rand(k+300),z=side*(5.2+3.18*rand(k+500));
          for(let h=0;h<9;h++){
            const i=k*9+h,H=.57+.93*rand(i);
            put(this.grass[h%3],null,x+.67*(rand(i+439)-.5),H*.42,z+.64*(rand(i+145)-.5),.5*(rand(i+23)-.5),0,.66*(rand(i+21)-.5)+.08*sin(t*2.1+z),.08,H,.07);
          }
        }
        if(this.armies[0].units.some(u=>u.concealed&&u.z*side>0))put(this.signal,null,-5.6,1.68,side*6.78,0,0,0,1.45,1.9,1.45);
      }
      if(arena){
        if(!this.camp)makeCamp(this,arena);
        this.camp.visible=!arena.intro?.phase;
        for(const o of arena.cover)if(o.kind!=='guard')put(this.shade,null,o.x-.45,.022,o.z-.14,-PI/2,0,0,o.r*3.4,o.r*3.7,1);
        if(!this.reduced)for(const a of arena.actors){
          if(a.run>.14||a.motion)for(let j=0;j<6;j++){
            const f=(t*1.55+j/6)%1,side=j%2?1:-1;
            const xx=a.x-cos(a.yaw)*(.55+f)+side*.21,zz=a.z-sin(a.yaw)*(.55+f)+side*.29;
            put(this.dust,null,xx,.1+.26*f,zz,0,PI/2-arena.yaw,0,(1-f)*1.32,(1-f)*.61,1);
          }
        }
        // A descending gold ring marks the rival's committed landing line.
        const dive=vault(arena.q,this.reduced);
        if(dive?.dive){
          const q=arena.q,r=.83+(1-dive.t)*.76;
          for(let j=0;j<18;j++){
            const a=PI*2*j/18;
            put(this.landing,null,q.x+cos(q.aim)*1.95+cos(a)*r,.063,q.z+sin(q.aim)*1.95+sin(a)*r,0,-a-PI/2,0,.11*r,.022,.04);
          }
        }
        for(const b of arena.puffs||[]){             // dust thrown up by a roll, a landing or a fall
          for(let j=0;j<b.n;j++){
            const f=b.t/b.life,a=j*2.4+b.x,r=b.r*(.25+f)*(.6+.5*rand(j+7));
            put(this.dust,null,b.x+cos(a)*r,.08+.42*f*rand(j+3)*b.r,b.z+sin(a)*r,0,Math.atan2(this.cam.position.x-b.x,this.cam.position.z-b.z),0,(1-f)*1.5*b.r,(1-f)*.8*b.r,1);
          }
        }
        if(arena.flash>0){
          const f=.31-arena.flash,{x,y,z}=arena.impact;
          for(let i=0;i<21;i++){
            const v=f*(1.8+rand(10+i)*3),size=(1-f/.31)**1.18;
            put(this.spark,null,x+v*sin(i),y+v*(rand(i+32)*1.58-.62-f),z+v*cos(i),i,.72,i*2.41,.019*size,.19*size,.012*size);
          }
        }
      }else if(this.camp){
        this.camp.visible=false;
        for(const line of this.trails||[])line.visible=false;
      }
      for(const army of this.armies){
        const a=army.side,i=a>0?0:1;
        this.mounts(army,duel?duel.white[i]:(army.white??(this.chapter&&i===0)));
        if(duel)rider(army,i,duel,t,this);
        const shot=state.shots.find(s=>s.index===i&&s.age<1.2);
        if(arena)army.banners.forEach((place,j)=>place(t,-a*12.6,-8+j*7.9,true));
        else if(duel?.pov&&i===1)army.banners.forEach((place,j)=>place(t,8.1+j*.7,-5+j*3.4));
        else if(duel)army.banners.forEach((place,j)=>place(t,-a*(2.74+j*2.17),-5-j));
        else if(this.chapter)army.banners.forEach((place,k)=>place(t,-a*(army.front+[1.76,4.04,2.63][k]),[4.51,-5.62,-8.28][k],true));
        else army.banners.forEach((place,i)=>place(t,-a*(army.front+[3.07,5.11,2.13][i]),[.94,-3.74,-8.8][i]));
        for(const u of army.units){
          if(u.concealed||!u.alive&&u.down>=1)continue;
          if(this.soft&&arena&&u.priority%4&&Math.abs(u.x)>10.5)continue;
          if(arena?.intro?.phase&&occludes(this.cam.position,arena.intro.phase===1?arena.p:arena.q,u,1.9))continue;
          if(arena?.film&&!arena.intro){if(arena.blocks(u,this.cam))continue;}
          else if(arena&&!arena.intro&&(u.x-arena.p.x)*cos(arena.yaw)+(u.z-arena.p.z)*sin(arena.yaw)<-2.85)continue;
          if(arena&&!arena.film&&!arena.intro&&(occludes(this.cam.position,arena.p,u,.51)||(this.compact&&u.priority%3===2&&Math.hypot(u.x-arena.p.x,u.z-arena.p.z)>9)))continue;
          const archer=u.archer&&(!duel||!!arena);
          const draw=archer?(shot?1-ease((shot.age-.22*rand(u.id+24))/.3):.16+.12*sin(t*1.5+u.phase)):0;
          pose(army.mesh,u,t,this.shade,archer,draw);
          put(this.contact,null,u.x,.016,u.z,-PI/2,0,-u.yaw,.73,.98,1);
          if(u.run>.25&&!this.reduced){
            const f=(t*1.8+rand(u.id))%1;
            put(this.dust,null,u.x-a*.56,.2+.19*f,u.z,0,0,0,1.49-f,.88-f*.55,1);
          }
        }
      }
      effects(this,state,t);
      for(const m of this.instances)m.instanceMatrix.needsUpdate=true;
      if(this.ink)this.ink.draw();else this.r.render(this.scene,this.cam);
      this.dirty=false;
    }
    // When a device has no WebGL, project the same positions and camera
    // into a lightweight canvas view. Combat timing and commands still work.
    // Software WebGL can stall on thousands of individual pieces of armor.
    // Draw the same moving files as ink standards in the commander's view.
    ranks(state){
      if(!this.scroll){
        this.scroll=document.createElement('canvas');
        this.host.append(this.scroll);
      }
      const board=this.scroll,w=this.w,h=this.h,d=min(2,devicePixelRatio||1.5);
      board.style.display='block';this.canvas.style.display='none';
      if(board.width!==Math.round(w*d)||board.height!==Math.round(h*d)){
        board.width=Math.round(w*d);board.height=Math.round(h*d);
      }
      const c=board.getContext('2d'),paper=W.surfaces.peaks;
      c.setTransform(d,0,0,d,0,0);
      // Repaint the mountain wash only when the lens or source changes.
      // Avoid resampling the full panorama on each software-rendered frame.
      const k=min(w/22,h/20)*this.zoom,wide=min(2.3,max(1,w/h*.7));
      const key=[board.width,board.height,k,paper?.naturalWidth].join('/');
      if(key!==this.rankKey){
        const plate=this.rankPlate??=document.createElement('canvas');
        plate.width=board.width;plate.height=board.height;
        const p=plate.getContext('2d');p.scale(d,d);
        p.fillStyle='#eee9dd';p.fillRect(0,0,w,h);
        if(paper?.naturalWidth){
          p.globalAlpha=.48;p.drawImage(paper,0,0,w,h);p.globalAlpha=1;
        }
        const wash=p.createRadialGradient(w/2,h*.5,0,w/2,h*.5,max(h*.65,k*wide*11));
        wash.addColorStop(0,'#fff9ec');wash.addColorStop(.65,'#eee9deec');wash.addColorStop(1,'#ccc6bd30');
        p.fillStyle=wash;p.fillRect(0,0,w,h);
        this.rankKey=key;
      }
      c.drawImage(this.rankPlate,0,0,w,h);
      c.translate(w/2,h*.51);c.scale(k*wide,k);c.rotate(-this.orbit);
      c.lineCap='round';
      const ink='#1d222a',colors=this.armies.map((a,i)=>({shu:'#56dbdf',wei:'#ffc05f',wu:'#ff7461'})[a.f.id]||a.f.color||['#56dbdf','#ffc05f'][i]);
      const stroke=(x,y,u,v,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
      if(!this.reeds){
        this.reeds=new Path2D();
        for(const side of [-1,1])for(let j=0;j<115;j++){
          const x=side*(5.1+3.6*rand(j)),y=3.25+5.6*rand(j+74);
          this.reeds.moveTo(x,y);this.reeds.lineTo(x+.27,y-.93*rand(j+25));
        }
      }
      c.lineWidth=.075;c.strokeStyle='#52574794';c.stroke(this.reeds);
      if(state.lure){
        // All cues live on the field, so a rotated view still shows which
        // side is moving. The wall never gets a pursuit arrow.
        const chase=state.orders[1]==='charge',phase=state.lure;
        const teal='#006470',rust='#992f1b';
        c.save();c.lineJoin='round';
        const arrow=(x,y,tx,ty,color)=>{
          c.save();c.translate(x,y);c.rotate(Math.atan2(ty-y,tx-x));
          const d=Math.hypot(tx-x,ty-y);
          for(const [tone,r] of [['#fff8df',.65],[color,.31]]){
            stroke(0,0,d,0,tone,r);
            c.beginPath();c.moveTo(d-.86,-.75);c.lineTo(d,0);c.lineTo(d-.86,.75);c.stroke();
          }
          c.restore();
        };
        if(state.hidden||phase<.25)arrow(0,.8,0,4.4,teal);
        if(state.hidden||phase<.56){
          c.save();c.setLineDash([.32,.32]);c.lineWidth=.14;c.strokeStyle=teal;
          for(const side of [-1,1]){
            c.beginPath();c.moveTo(side*6.6,5);c.quadraticCurveTo(side*6.6,-1,side*2.1,.6);c.stroke();
          }
          c.restore();
        }
        if(phase>=.25&&chase&&phase<.56)arrow(0,-3.4,0,1.6,rust);
        if(phase>=.25&&!chase){
          // The line follows the foremost standing enemy, outside the trap.
          const y=this.armies[1].units.reduce((v,u)=>u.down?v:max(v,-u.x),-8)+.85;
          stroke(-4.8,y,4.8,y,'#fff8df',.76);stroke(-4.8,y,4.8,y,rust,.33);
          for(const x of [-4.8,4.8])stroke(x,y-.55,x,y+.55,rust,.32);
        }
        if(phase>=.56&&chase){
          for(const side of [-1,1])arrow(side*6,2,side*2,-.5,teal);
        }
        c.restore();
      }
      for(const [i,a] of this.armies.entries())for(const u of a.units){
        if(u.down>=1)continue;
        c.save();c.translate(u.z,-u.x);c.scale(1/wide,1);
        c.globalAlpha=u.concealed?.58:1-u.down;
        c.rotate(u.yaw-PI/2);
        const size=max(.94,7/k);
        c.scale(size,size);
        c.fillStyle=ink;c.beginPath();c.arc(0,0,.45,0,2*PI);c.fill();
        c.fillStyle=colors[i];c.beginPath();
        if(u.archer)c.arc(0,0,.24,0,2*PI);
        else {c.moveTo(0,-.41);c.lineTo(.31,.26);c.lineTo(0,.15);c.lineTo(-.31,.26);}
        c.fill();
        if(!u.concealed)stroke(.32,0,.32,-.78-.32*u.attack,ink,.085);
        c.restore();
      }
      for(const shot of state.shots)for(let j=0;j<16;j++){
        const p=(shot.age-.28*rand(j+27))/1.23;
        if(p<0||p>1)continue;
        const x=rand(j+78)*9-4.5,y=(shot.index?-1:1)*(6-11*p);
        stroke(x,y,x,y+(shot.index?-1:1)*.86,'#932e20',.11);
      }
      this.dirty=false;
    }
    projected(state){
      const c=this.ctx,w=this.w,h=this.h,cam=this.cam;
      c.clearRect(0,0,w,h);
      const plate=state.duel?.arena?.escort?W.surfaces.peaks:W.surfaces.bastion;
      if(plate?.naturalWidth){
        const ph=h*.57,pw=ph*plate.naturalWidth/plate.naturalHeight;
        c.fillStyle='#f9f9f7';c.fillRect(0,0,w,h);c.drawImage(plate,(w-pw)/2,0,pw,ph);
        c.strokeStyle='#23232650';c.lineWidth=.84;c.beginPath();
        for(let i=0;i<280;i++){
          const y=(.52+rand(i+4)*.5)*h,x=rand(i+11)*w;
          c.moveTo(x,y);c.lineTo(x+(x-w/2)*(.002+.044*rand(i)),y+rand(i+15)*3);
        }
        c.stroke();
      }
      const project=(x,y,z)=>{const p=vec(x,y,z).project(cam);return [(1+p.x)*w/2,(1-p.y)*h/2,p.z]};
      if(state.duel?.arena?.guided||this.chapter&&!state.duel){
        for(const a of this.armies)for(let row=min(15,Math.ceil(a.remaining*1.65));row>=0;row--){
          for(let j=-28;j<=28;j++){
            const X=-a.side*(14.4+row*1.16),Z=j*1.04+rand(j+37)*.3;
            const [x,y,d]=project(X,0,Z);if(d<0||d>1||x<-24||x>w+24)continue;
            const k=(y-project(X,1.78,Z)[1])/1.78;if(k<=0)continue;
            c.fillStyle=row>6?'#626164':'#28292e';c.fillRect(x-k*.25,y-1.38*k,.5*k,1.4*k);
            c.fillRect(x-k*.15,y-1.77*k,.32*k,.43*k);c.fillRect(x+k*.31,y-2.64*k,.06*k,2.5*k);
            if(Math.abs(j)%8===5&&row%5===0){c.fillRect(x,y-4.5*k,.06*k,4.5*k);c.fillStyle=a.f.color;c.fillRect(x,y-4.5*k,1.1*k,1.85*k);}
          }
        }
      }
      if(!state.duel)for(const side of [-1,1]){
        for(let j=0;j<160;j++){
          const X=-3.25-5.6*rand(j+74),Z=side*(5.1+3.45*rand(j));
          const [x,y,d]=project(X,0,Z),[u,v]=project(X,.74+rand(j+25)*.68,Z+.16);
          if(d<=0||d>=1)continue;
          c.strokeStyle=['#484842','#92907a','#b9b69f'][j%3];c.lineWidth=2;
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
        }
        if(this.armies[0].units.some(u=>u.concealed&&u.z*side>0)){
          const [x,y]=project(-5.6,1.68,side*6.78);
          c.fillStyle='#60e1ed';c.font='bold 18px sans-serif';c.fillText('◆',x,y);
        }
      }
      const figures=this.armies.flatMap(a=>a.units.filter(u=>!u.concealed&&u.down<1).map(u=>{
        const [x,y,d]=project(u.x,0,u.z);return {u,a,x,y,d,k:(y-project(u.x,1.8,u.z)[1])/72};
      })).sort((a,b)=>b.d-a.d);
      const arena=state.duel?.arena;
      if(arena){
        for(const o of arena.cover){
          if(arena.intro?.phase||o.kind==='guard'||occludes(cam.position,arena.p,o,o.r))continue;
          const [x,y,d]=project(o.x,0,o.z),k=(y-project(o.x,2,o.z)[1])/2;
          if(d<0||d>1||k<=0)continue;
          figures.push({x,y,d,k,obstacle:o});
        }
      }
      if(state.duel){
        for(const [i,a] of this.armies.entries()){
          const unit=arena?.actors[i];
          if(arena&&this.pov&&!i)continue;
          const bx=unit?unit.x:-a.side*(1.88-.52*state.duel.closing),bz=unit?unit.z:0;
          const [x,y,d]=project(bx,0,bz);
          const k=(y-project(bx,2.55,bz)[1])/102;
          if(d>1||d<0||k<=0)continue;
          if(!unit||unit.mounted)figures.push({d:d+1e-6,horse:()=>{
          c.save();c.translate(x,y);c.scale(k*a.side,k);
          const coat=state.duel.white[i]?'#e9e9e6':'#252527';
          const h=unit?.ride,rhythm=unit?.strideMetres||2.63,canter=h?h.canter:ease((rhythm-2.45)/.84);
          const stride=(h?h.beat:unit?.step||0)/(2*PI),run=h?h.run:unit?.run||0;
          const gallop=h?h.gallop:0;
          const bounce=run*mix(.91*cos(4*PI*stride+.968),(1.86-.48*gallop)*cos(2*PI*stride-2.35-.35*gallop),canter)-7*(h?.leap||0);
          c.lineCap='round';c.lineJoin='round';
          const ink='#131419';
          for(const s of [-1,1]){
            if(s>0){
              c.save();c.translate(0,bounce);
              c.fillStyle=coat;c.strokeStyle=ink;c.lineWidth=1;
              const path=new Path2D('M-30 -44 Q-32 -57 -24 -58 Q-21 -60 -11 -56 Q-5 -54 10 -57 C24 -59 20 -75 34 -77 L35 -83 L39 -78 L42 -82 L42 -76 L53 -63 L50 -59 Q47 -57 40 -64 L36 -66 Q32 -59 30 -49 Q31 -38 21 -37 Q5 -32 -10 -36 Q-29 -30 -30 -44 Z');
              c.fill(path);c.stroke(path);
              c.fillStyle=ink;c.fill(new Path2D('M10 -55 Q23 -71 17 -68 C26 -72 24 -79 35 -78 Q27 -73 24 -65 Z'));
              c.beginPath();c.ellipse(41,-72,1.2,1,-.4,0,2*PI);c.fill();
              c.beginPath();c.moveTo(-27,-52);c.bezierCurveTo(-38,-51,-29-run*13,-35,-40-13*run,-22-15*run);c.bezierCurveTo(-31-6*run,-26,-28,-36,-27,-48);c.fill();
              c.restore();
            }
            for(const e of [-1,1]){
              const f=h?h.feet[(e+1)+(s+1)/2]:footCycle(e>0,s>0,stride,canter,gallop,rhythm,run);
              const x0=e*21+1.8*s,hoof=x0+f.travel*34,y=-3-35*(f.lift+.089*sin(f.toe));
              const knee=x0*.48+hoof*.52+e*(3+f.fold*7),ky=-18+y*.36;
              const leg=new Path2D();leg.moveTo(x0-7,-48+bounce);
              leg.quadraticCurveTo(x0-7,-34+bounce,knee-2.2,ky);
              leg.lineTo(hoof-1.4,y);leg.lineTo(hoof+1.4,y);leg.lineTo(knee+2.3,ky);
              leg.quadraticCurveTo(x0+7,-36+bounce,x0+7,-48+bounce);
              c.strokeStyle=ink;c.lineWidth=1.55;c.stroke(leg);
              c.fillStyle=s===1?coat:'#505055';c.fill(leg);
              c.strokeStyle=ink;c.lineWidth=3.3;c.beginPath();c.moveTo(hoof-1,y);c.lineTo(hoof+2.2,y+.9);c.stroke();
            }
          }
          c.restore();
          }});
          figures.push({a,x,y:unit&&!unit.mounted?y:y-31*k,k,d,u:{arc:vault(unit,this.reduced),down:0,run:unit?.run||0,stride:unit?.step||0,attack:unit?max(sin(unit.cut/.48*PI),ease((unit.follow||0)/.31),unit.wind?ease(1-unit.wind/.3):0)-unit.guard*1.1-(unit.wind>.32?.32:0):state.duel.move[i]==='parry'?0:state.duel.closing}});
        }
      }
      figures.sort((a,b)=>b.d-a.d);
      for(const {u,a,x,y,k,d,obstacle,horse} of figures){
        if(horse){horse();continue;}
        if(d>1||d<0||k<=0||k>h/10&&!obstacle)continue;
        if(obstacle){
          c.save();c.translate(x,y);c.scale(k,k);
          if(obstacle.kind==='rocks'){
            c.fillStyle='#45464a';c.beginPath();c.ellipse(0,-.95,1.35,1.18,.25,0,PI*2);c.fill();
          }else{
            c.fillStyle='#55565a';c.fillRect(-1,-2,2,2);
            c.strokeStyle='#dedede';c.lineWidth=.09;c.strokeRect(-.93,-1.95,1.86,1.9);
            c.beginPath();c.moveTo(-1,-2);c.lineTo(1,0);c.moveTo(1,-2);c.lineTo(-1,0);c.stroke();
          }
          c.restore();continue;
        }
        if(arena&&u.x!=null&&(occludes(cam.position,arena.intro?.phase===2?arena.q:arena.p,u,arena.intro?.phase?1.9:.92)||this.pov&&occludes(cam.position,arena.q,u,1.18)))continue;
        c.save();c.translate(x,y);c.scale(k*a.side*(u.down?-1:1)*(u.frame||1)*(u.tall||1),k*(u.tall||1));
        c.lineCap='round';const colour=a.f.id==='shu'?'#b6b8bb':a.f.id==='wei'?'#2b2c32':'#6f6f72';
        const line=(col,w,x,y,b,d)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.stroke();};
        const disc=(col,r,x,y)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
        const sigil=(x,y)=>{
          c.save();c.translate(x,y);c.fillStyle=({shu:'#50dce6',wei:'#ffc358',wu:'#f36043'})[a.f.id]||'#dfdfdf';
          c.lineWidth=1.2;c.strokeStyle='#171819';
          if(a.f.id==='wu')disc(c.fillStyle,4,0,0);
          else{const shape=new Path2D(a.f.id==='shu'?'M0 -5L5 0L0 5L-5 0Z':'M-6 -5L0 -1L6 -5L6 0L0 5L-6 0Z');c.fill(shape);c.stroke(shape);}
          c.restore();
        };
        const s=sin(u.stride)*u.run*12;
        const kit=W.surfaces.kit,cols=kit.naturalWidth/2,rows=kit.naturalHeight/2;
        c.fillStyle='#160f0a88';c.beginPath();c.ellipse(6,0,18,4,0,0,2*PI);c.fill();
        if(u.arc){
          c.translate(0,-39-40*u.arc.y);c.rotate(u.arc.rx+u.arc.rz);c.scale(cos(u.arc.ry),1);c.translate(0,39);
          c.strokeStyle='#effaffcc';c.lineWidth=3;c.beginPath();c.arc(6,-40,58,-1.4+u.arc.t,-.14+u.arc.t);c.stroke();
        }
        for(const a of [-1,1])line('#231f1c',7,0,-31,a*(7+s),-3);
        c.fillStyle=u.tunic<.23?'#e7e7e8':colour;
        const cloak=new Path2D(u.cape<.61?'M-8 -54L-10 -24L10 -24L8 -53Z':'M-8 -54L-19 -21L10 -24L8 -53Z');c.fill(cloak);
        if(cols&&!(u.tunic<.23))c.drawImage(kit,0,0,cols,rows,-9,-52,18,22);
        line('#202125',3,-10,-37,9,-37);
        line(colour,4,-8,-53,7,-53);
        disc('#e7e5e3',7,1,-59);disc('#242329',8,0,-65);line('#dddedf',2,-9,-62,10,-62);
        if(u.face===1||u.face===4){disc('#16161b',4,-1,-71);line(u.face===1?colour:'#eeeeef',3,-8,-63,8,-63);}
        else if(u.face===2){c.fillStyle='#acadaf';c.fill(new Path2D('M-18 -61L0 -77L18 -61Z'));}
        else if(u.face!==0)line(colour,4,0,-73,-8,-78);
        if(u.face===2||u.face===3)line('#2b2224',4,3,-55,6,-50);
        if(u.archer&&!state.duel){
          line('#a8a9ae',4,0,-49,14,-46);
          c.strokeStyle='#171719';c.lineWidth=2.3;c.beginPath();c.arc(9,-46,19,-1.3,1.3);c.closePath();c.stroke();
          line(colour,4,-7,-41,-11,-57);sigil(0,-46);
          c.restore();continue;
        }
        const angle=(.89+(u.stance||0)*.54)*(1-u.attack);
        if(u.sword)line('#ebf8ff',3,0,-36,9+33*cos(angle),-37-33*sin(angle));
        else{
          line('#312f32',2,-6,-36,12+55*cos(angle),-38-55*sin(angle));
          line('#e0f3ff',3,12+48*cos(angle),-38-48*sin(angle),12+58*cos(angle),-38-58*sin(angle));
        }
        if(u.tower){c.fillStyle=colour;c.strokeStyle='#bbbcc0';c.fillRect(-1,-55,19,34);c.strokeRect(-1,-55,19,34);sigil(8,-36);c.restore();continue;}
        disc('#151619',13,8,-36);disc(colour,11,8,-36);
        if(cols){
          c.beginPath();c.arc(8,-36,12,0,PI*2);c.clip();
          c.drawImage(kit,cols,rows,cols,rows,-4,-48,24,24);
        }
        sigil(8,-36);
        c.restore();
      }
      for(const shot of state.shots||[]){
        for(let j=0;j<17;j++){
          const u=(shot.age-.3*rand(j+27))/1.24;
          if(u<0||u>1)continue;
          const point=q=>project((shot.index?-1:1)*(q*11-6.5),1.5*(1-q)+(8+5*rand(j+2))*q*(1-q),rand(j+78)*10-7);
          const [x,y]=point(u),[xx,yy]=point(u-.055);
          c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=1.7;c.strokeStyle='#28292b';c.stroke();c.beginPath();c.moveTo(x,y);c.lineTo(.74*x+.26*xx,.74*y+.26*yy);c.lineWidth=2.6;c.strokeStyle='#dfedff';c.stroke();
        }
      }
      if(arena&&this.pov){
        const u=arena.p,s=min(w,h),thrust=sin(PI*u.cut/.48),v=choreography(u);
        const guard=ease(u.guard/.09),sw=v.sweep*(v.turn-.5);
        const x=w*.83-s*(.22*thrust+.14*guard+sw*.4),y=h*.94-s*(.27*thrust+.19*guard+.08*v.rise);
        const tipX=w*.56-s*(.38*guard+.08*thrust+sw),tipY=h*.57-s*(.17*guard+.11*thrust+v.rise*.17);
        c.save();c.translate(x,y);c.rotate(Math.atan2(tipY-y,tipX-x));c.scale(s/450,s/450);
        const d=Math.hypot(tipX-x,tipY-y)*450/s;
        const shape=(fill,...points)=>{c.beginPath();for(const [a,b] of points)c.lineTo(a,b);c.closePath();c.fillStyle=fill;c.fill();};
        shape('#18181b',[-250,-20],[d-40,-4],[d-40,4],[-250,20]);
        shape('#87633a',[-250,-11],[d-44,-2],[d-44,1],[-250,-5]);
        shape('#d5ae64',[d-63,-6],[d-47,-5],[d-47,5],[d-63,6]);
        shape('#25252a',[d-51,-4],[d-40,-9],[d,0],[d-40,9],[d-51,4]);
        shape('#ffffff',[d-49,0],[d-40,-7],[d,0]);
        shape('#9ebdcc',[d-49,0],[d-40,7],[d,0]);
        for(let j=0;j<4;j++){c.fillStyle='#121318';c.strokeStyle='#9b9081';c.beginPath();c.ellipse(-10*j,-1,8,20,.14,0,PI*2);c.fill();c.stroke();}
        c.restore();
      }
      this.dirty=false;
    }
    release(){
      if(!this.r)return;
      const used=new Set();
      this.scene?.traverse(o=>{
        if(o.shadow)used.add(o.shadow);
        if(o.isInstancedMesh)used.add(o);
        if(o.geometry)used.add(o.geometry);
        if(o.material){used.add(o.material);if(o.material.map)used.add(o.material.map);}
      });
      this.ink?.dispose();this.ink=null;used.forEach(x=>x.dispose());this.r.dispose();this.r=null;
    }
    dispose(){
      this.endGesture?.();
      const h=this.host;h.onlostpointercapture=h.oncontextmenu=h.onpointerdown=h.onpointermove=h.onpointerup=h.onpointercancel=h.onwheel=null;
      const renderer=this.r;
      this.release();
      if(renderer)renderer.forceContextLoss();
      this.scroll?.remove();this.canvas.remove();
    }
  }
  W.BattleField=Field;
  // What the open field (fraystage.js) borrows from this renderer.
  W.fieldKit={equipment,batch,put,bone,pose,rider,texture,rand,ease,mix,sat,vec,banner,pigment,PLATE,METAL,CLOTH,trim,iron,black,wood};
})(window.WARFARE,window.THREE);
