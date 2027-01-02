// A sealed page leaves a trace in the open city. The same river and
// avenue are visible from the wall, the street and the incoming flight.
(function(W,T){
'use strict';
const {PI,sin,cos,min,hypot}=Math;
const brass='#eab452',red='#a43422',wood='#613826';
function hull(k){
  const rail=x=>.135+.087*(Math.abs(x)/.66)**3;
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.11,w=.37-.24*(Math.abs(x)/.66)**3;
    k.box(x,-.055,0,.112,rail(x)+.055,w,{col:i%2?wood:'#754332',top:'#c99659',lean:-.018});
    for(const side of [-1,1]){
      k.box(x,rail(x),side*w*.5,.111,.025,.025,{col:red,top:brass});
      k.box(x,.047,side*w*.48,.111,.009,.018,{col:brass});
    }
  }
  for(const x of [-.46,-.15,.17,.44])k.box(x,rail(x)+.008,0,.058,.017,.282,{col:'#ae7949'});
}
function crossing(k,a){
  hull(k);
  // Fine scumbled ripples on either side. Broken strokes leave enough
  // painted water between the hull and its reflection to carry the current.
  for(const side of [-1,1]){
    for(const [start,end,w] of [[-.62,-.28,.21],[-.21,.41,.237],[.5,.69,.18],[-.36,.13,.282]]){
      const arc=Array.from({length:6},(_,i)=>{
        const x=start+(end-start)*i/5;
        return [x,-.008,side*(w-.117*x*x+.012*sin(x*9))];
      });
      k.bar(arc,.009,.004,{col:'#bad7be'});
    }
  }
  const cloth=a.oar?'#b34229':'#145c63';
  k.cyl(-.08,.13,-.085,.021,.012,.87,8,{col:wood});
  k.box(-.08,.95,-.09,.35,.026,.024,{col:brass});
  k.box(-.204,.974,-.09,.238,.068,.008,{col:red});
  // Reed battens, a cream border and a sun on a convex battened sail.
  const sail=(u,v)=>[-.08+(u-.5)*(.59-.15*v),.33+.57*v,.025+.117*sin(PI*u)*sin(PI*v)];
  k.piece('plain',b=>{
    for(const side of [1,-1])k.sheet(b,(u,v)=>{
      const [x,y,z]=sail(side===1?u:1-u,v);
      return [x,y,z+side*.002];
    },12,10,1,1,cloth,(u,v)=>.8+.18*sin(u*PI));
  });
  for(let j=0;j<=5;j++){
    k.bar(Array.from({length:9},(_,i)=>{const [x,y,z]=sail(i/8,j/5);return [x,y,z+.004]}),.012,.012,{col:j%5?'#d8a96d':'#fae6b9'});
  }
  // A ferryman's knot or a sun, following the convex sail.
  if(a.pilot){
    for(const offset of [-.017,.017])k.bar(Array.from({length:65},(_,i)=>{
      const theta=i*PI/32;
      const [x,y,z]=sail(.5+.265*sin(theta),.5+.19*sin(theta*2)+offset);
      return [x,y,z+.01+.006*cos(theta)];
    }),.012,.011,{col:offset>0?'#ffe69d':'#e1a549'});
    for(const side of [-1,1]){
      const tassel=[[0,.492],[.058,.333],[.039,.259]].map(([u,v])=>{
        const [x,y,z]=sail(.5+side*u,v);return [x,y,z+.019];
      });
      k.bar(tassel,.011,.009,{col:'#fcd579'});
    }
  }else k.piece('plain',b=>k.sheet(b,(u,v)=>{
    const r=1-v*.999,theta=u*PI*2;
    const [x,y,z]=sail(.5+.124*r*cos(theta),.5+.112*r*sin(theta));
    return [x,y,z+.012];
  },20,3,1,1,'#ffe69d'));
  for(const side of [0,1])k.bar(Array.from({length:9},(_,j)=>{
    const [x,y,z]=sail(side,j/8);return [x,y,z+.005];
  }),.012,.013,{col:'#f4c57a'});
  for(const side of [-1,1])k.bar([[-.08,.94,-.085],[side*.58,.20,-.09]],.006,.006,{col:'#bfaa81'});
  if(a.oar){
    k.bar([[-.46,.35,.08],[-.34,.21,.23],[-.14,-.015,.49]],.021,.019,{col:wood});
    k.bar([[-.22,.075,.386],[-.14,-.015,.49]],.064,.024,{col:'#a2653d'});
  }else{
    k.box(-.35,.17,0,.33,.127,.29,{col:'#1c7176',lean:.041,top:'#5c9393'});
    for(const x of [-.46,-.24])k.box(x,.293,0,.015,.009,.226,{col:brass});
  }
  // The owner returns the kitten to the bow after a safe crossing.
  if(a.kitten){
    k.box(.46,.182,0,.087,.086,.062,{col:'#c88b51'});
    k.box(.48,.264,.012,.083,.061,.069,{col:'#f2c98d'});
    for(const x of [.455,.505]){
      k.cyl(x,.325,.011,.02,.001,.03,5,{col:'#c57c50'});
      k.box(x,.295,.048,.009,.009,.009,{col:'#2c190f'});
    }
    k.box(.48,.282,.048,.018,.01,.01,{col:'#a13c29'});
    k.bar([[.42,.20,0],[.38,.228,0],[.395,.28,0]],.014,.014,{col:'#ca8754'});
  }
}
function arch(k){
  // Hang the beam from the two avenue trees at z = .6 + 14 × .98.
  for(const side of [-1,1]){
    k.bar([[1.55*side,.985,0],[.7*side,.88,0],[.52*side,.87,0]],.013,.013,{col:wood});
    k.box(.51*side,.837,0,.049,.08,.048,{col:brass});
    k.cyl(.51*side,.75,0,.025,.013,.096,8,{col:red});
  }
  k.box(0,.846,0,1.14,.047,.042,{col:red,top:brass,bottom:true});
  k.box(0,.85,.022,1.11,.006,.006,{col:brass});
}
function bronze(k){
  k.cyl(0,-.04,0,.009,.009,.04,6,{col:brass});
  k.cyl(0,-.168,0,.064,.042,.133,12,{col:'#49705e'});
  k.cyl(0,-.179,0,.072,.062,.02,12,{col:brass});
  for(const y of [-.138,-.062,-.044]){
    const r=.04-y*.18;
    k.cyl(0,y,0,r,r,.008,12,{col:brass});
  }
  for(const y of [-.086,-.111])for(let j=0;j<8;j++){
    const angle=j*PI/4;
    k.cyl(sin(angle)*.052,y,cos(angle)*.052,.007,.007,.011,5,{col:'#efc876'});
  }
  k.cyl(0,-.217,0,.012,.009,.046,6,{col:wood});
  k.cyl(0,-.26,0,.018,.009,.052,7,{col:red});
}
// A hinged lid and the object under it share the scaffold's coordinates.
// Only instantiate this tiny detail when someone crosses to the shelf.
W.watchBox=function(towns,site,river){
  const L=site.ladder,hinge=new T.Object3D();
  const x=L.x+L.side*.385,y=L.shelf+.081,z=L.z-.103;
  let lid,token,amount=0;
  function part(name,make){
    const k=new W.Kit();make(k);
    const mesh=new T.InstancedMesh(k.geometry('plain'),towns.cloth,1);
    mesh.name=name;mesh.frustumCulled=false;
    mesh.setColorAt(0,new T.Color(0xffffff));site.town.add(mesh);
    return mesh;
  }
  function build(){
    lid=part('Lacquer lid',k=>{
      k.box(0,0,.047,.112,.012,.096,{col:'#85281a',bottom:true,top:'#a34129'});
      for(const side of [-1,1]){
        k.box(side*.04,-.001,.047,.009,.015,.099,{col:'#e1aa49',bottom:true});
        k.box(0,-.001,.047+side*.044,.10,.014,.004,{col:'#efbf65',bottom:true});
      }
      k.box(0,-.008,.096,.019,.017,.005,{col:brass,bottom:true});
      k.box(0,-.001,.047,.025,.016,.022,{col:'#b47431',bottom:true});
    });
    token=part(river?'Knotted cord':'Watch slips',k=>{
      if(river){
        const curve=Array.from({length:45},(_,i)=>{
          const a=i*PI/22;return [.036*sin(a),.006+.005*cos(a*3),.025*sin(a*2)];
        });
        k.bar(curve,.005,.005,{col:'#f9d274'});
        k.cyl(0,.003,0,.009,.006,.011,7,{col:'#b3261c'});
      }else{
        for(let i=-2;i<=2;i++){
          k.box(.016*i,0,0,.014,.004,.056,{col:'#f9d782'});
          k.box(.016*i,.004,0,.003,.002,.012+.005*i,{col:'#48291c'});
        }
        for(const v of [-.018,.018])k.box(0,.004,v,.08,.002,.003,{col:red});
      }
    });
  }
  return {update(q,dt,still){
    if(!q?.step){
      if(lid)lid.visible=token.visible=false;
      amount=0;return false;
    }
    if(!lid)build();
    const goal=q.open?1:0;
    amount=still?goal:amount+Math.max(-dt*2.5,min(dt*2.5,goal-amount));
    const t=amount*amount*(3-2*amount);
    lid.visible=true;
    hinge.rotation.x=-t*1.64;hinge.position.set(x,y,z);hinge.updateMatrix();
    lid.setMatrixAt(0,hinge.matrix);lid.instanceMatrix.needsUpdate=true;
    token.visible=t>.43;
    if(token.visible){
      hinge.rotation.x=.35*t;
      hinge.position.set(x,y+.005+t*.021,z+.047);hinge.updateMatrix();
      token.setMatrixAt(0,hinge.matrix);token.instanceMatrix.needsUpdate=true;
    }
    return amount!==goal;
  }};
};
W.homecoming=function(towns,s,river){
  const root=new T.Group(),o=new T.Object3D(),color=new T.Color();
  root.name=river?'Ferry landing':'Avenue chimes';root.visible=false;
  let page,model,other,prize,epoch=-Infinity,time=0,solo=-1;
  const point=new T.Vector3();
  // Project the instance itself, including the moving boat and swinging
  // bells. The nearest projected target wins even when the player turns.
  function pick(camera,width,height,x,y){
    if(!page||!root.visible)return -1;
    let index=-1,best=Infinity;
    const sample=(mesh,i,a,b,r,id)=>{
      point.set(a,b,0);
      o.matrix.fromArray(mesh.instanceMatrix.array,16*i);
      point.applyMatrix4(o.matrix);
      point.x+=s.p.x;point.y+=3.4;point.z+=s.p.y;point.project(camera);
      if(Math.abs(point.z)>=1)return;
      const distance=hypot((point.x+1)*width/2-x,(1-point.y)*height/2-y);
      if(distance<r&&distance<best){index=id;best=distance}
    };
    if(river){
      for(const h of [.23,.44,.65,.84])sample(model,0,-.08,h,Math.max(32,width*.15),0);
      for(const x of [-.46,-.2,.23,.48]){
        sample(model,0,x,.14,34,0);
        if(other.visible)sample(other,0,x,.21,26,1);
      }
    }else for(let i=0;i<5;i++)for(const y of [-.07,-.16,-.23])sample(model,i,0,y,28,i);
    return index;
  }
  const make=(build,count=1)=>{
    const k=new W.Kit();build(k);
    const mesh=new T.InstancedMesh(k.geometry('plain'),towns.cloth,count);
    mesh.frustumCulled=false;
    for(let i=0;i<count;i++)mesh.setColorAt(i,color.set('#ffffff'));
    root.add(mesh);return mesh;
  };
  // The boat carries a pair of silk streamers. In the capital, jade
  // pendants and silk tassels hang from either end of the bronze rack.
  function decoration(k){
    if(river){
      k.cyl(-.08,.98,-.085,.014,.009,.192,7,{col:wood});
      k.cyl(-.08,1.162,-.085,.026,.005,.047,7,{col:brass});
      for(const side of [-1,1]){
        const cloth=side<0?'#f2b844':'#b53925';
        k.piece('plain',b=>{
          for(const face of [1,-1])k.sheet(b,(u,v)=>{
            const t=face>0?u:1-u;
            return [-.08-t*(side<0?.51:.66),1.09+.047*side+.036*sin(t*8)-.083*t+.062*v,
              -.085+.042*sin(t*8+.2)];
          },14,1,1,1,cloth,()=>1);
        });
      }
      return;
    }
    for(const side of [-1,1]){
      const x=side*.527;
      k.bar([[x,.832,.038],[x,.627,.038]],.012,.014,{col:brass});
      for(const d of [-1,1]){
        k.bar([[x,.732,.04],[x+d*.057,.66,.04],[x,.595,.04]],.026,.026,{col:'#75ccac'});
        k.bar([[x,.596,.04],[x+d*.025,.493,.04]],.019,.019,{col:'#db4722'});
      }
      k.cyl(x,.57,.04,.028,.019,.036,8,{col:brass});
    }
  }
  function set(a){
    if(a===page)return;
    const last=page;
    page=a;epoch=-Infinity;root.visible=!!a;
    if(!a)return;
    if(!root.parent)s.town.add(root);
    if(river){
      // A different crossing may change the gear and the crew.
      if(!model||last?.oar!==a.oar||last?.kitten!==a.kitten||last?.pilot!==a.pilot){
        if(model){root.remove(model);model.geometry.dispose();model.dispose()}
        model=make(k=>crossing(k,a));model.name='Supply ferry';model.userData.pilot=!!a.pilot;
      }
      other??=make(k=>{
        hull(k);
        k.cyl(0,.135,0,.016,.012,.38,6,{col:wood});
        k.box(.118,.376,0,.23,.13,.009,{col:'#e8b450'});
        for(const x of [-.25,.24]){
          k.cyl(x,.16,0,.076,.06,.126,8,{col:'#254e5a'});
          k.cyl(x,.28,0,.043,.046,.078,8,{col:'#be8759'});
          k.cyl(x,.35,0,.108,.018,.063,9,{col:'#ddbd70'});
        }
      });
      other.name='Rescued skiff';other.visible=a.chart.includes(W.skiffAt(a.channel));
    }else if(!model){
      other=make(arch);other.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,14.32));
      model=make(bronze,5);model.name='Bronze bells';
    }
    if(a.salute&&!prize){
      prize=make(decoration);prize.name=river?'Silk streamers':'Jade knots';
      if(!river)prize.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,14.32));
    }
    if(prize)prize.visible=!!a.salute;
    animate(0,true,null,true);
  }
  function animate(dt,still,m,force=false){
    if(!page)return;
    const now=performance.now(),elapsed=(now-epoch)/1000;
    const end=river?5:solo<0?2.8:1;
    if(!force&&epoch===-Infinity&&(!m||Math.abs(m.z-14)>12||!river||still))return;
    if(!still)time+=dt;
    if(river){
      const wave=still?0:sin(time*1.21);
      const progress=still?0:min(1,elapsed/end),turn=2*PI*progress;
      // A small circuit within the navigable strip, clear of both banks.
      o.position.set(-2.88+.58*sin(turn),.027+.009*wave,12.91+.25*(1-cos(turn)));
      o.rotation.set(.022*wave,1.34-turn,.01*wave);o.scale.setScalar(1);
      o.updateMatrix();model.setMatrixAt(0,o.matrix);
      if(prize?.visible){prize.setMatrixAt(0,o.matrix);prize.instanceMatrix.needsUpdate=true}
      if(other.visible){
        o.position.set(-4.42,.018-.01*wave,13.87);
        o.rotation.set(-.014*wave,1.26,.021*wave);o.scale.setScalar(.61);o.updateMatrix();
        other.setMatrixAt(0,o.matrix);other.instanceMatrix.needsUpdate=true;
      }
    }else{
      for(let i=0;i<5;i++){
        const age=solo<0?elapsed-.44*i:solo===i?elapsed:Infinity,beat=age>=0&&age<.44;
        o.position.set((i-2)*.19,.846,14.32);
        o.rotation.set(0,0,still||age<0||age>1?0:.46*sin(age*19)*Math.exp(-age*4));
        o.scale.setScalar(1-page.score[i]*.18);o.updateMatrix();
        model.setMatrixAt(i,o.matrix);model.setColorAt(i,beat?color.setRGB(2.4,2.1,1.1):color.setRGB(1,1,1));
      }
      model.instanceColor.needsUpdate=true;
    }
    model.instanceMatrix.needsUpdate=true;
    if(elapsed>=end)epoch=-Infinity;
  }
  return {set,animate,pick,play(i=-1,reply=false){
    if(!page)return;
    // Answer from the mooring. Push off only after the last drum stroke.
    if(reply&&river){W.playVisitSignal(i?[0,0]:[0],true);return}
    solo=i;epoch=performance.now();
    W.playVisitSignal(river?i===1?[0,0,0]:[0,0]:i<0?page.score:[page.score[i]],river);
    if(!river&&i>=0)return ['Low','Mid','High'][page.score[i]];
  },get rescue(){return !!(river&&page&&other.visible)},get echo(){return !!page?.echo},
    get playing(){return epoch!==-Infinity},get earned(){return !!page}};
};
})(window.WARFARE,window.THREE);
