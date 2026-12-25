// People notice the weather. After everyone has been posed for the frame, those
// who are simply out and about put up an umbrella, wrap up warm, or stop to catch
// a snowflake. It never changes where anyone goes or whom they are with.
const mild=['walk','idle','view','chat','listening','picnic','sit','sip','read'],alone=['view','idle']
const lifeMax=190,lifeAt=new T.Object3D(),lifeTint=new T.Color(),lifeM=new T.Matrix4(),lifeN=new T.Matrix4(),lifeOut=new T.Matrix4()
let brollies=null,scarves=null,nearFlies=null,lifeReal=0
const brollyColours=['#e5484d','#f2b632','#2f8fd0','#38a07a','#f28ab2','#7b5cc4','#f5efe2','#ef7d3b'],scarfColours=['#c8323c','#e0a52e','#2f7fb8','#3a8f69','#8a55b0','#e8dcc6','#d9628f']
function painted(parts){
 const pos=[],norm=[],col=[]
 for(const [shape,shade] of parts){const g=shape.index?shape.toNonIndexed():shape,n=g.attributes.position.count;pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);for(let i=0;i<n;i++)col.push(...(typeof shade==='function'?shade(Math.floor(i/3),g.attributes.position,i):[shade,shade,shade]))}
 const g=new T.BufferGeometry();for(const [k,v] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));return g
}
function makeLife(){
 const many=(shape,n)=>{const m=new T.InstancedMesh(shape,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),n);m.setColorAt(0,lifeTint.set('#fff'));m.count=0;m.frustumCulled=false;town.add(m);return m}
 // The handle sits at the origin, in the hand. Eight panels, alternately shaded.
 const top=new T.SphereGeometry(.56,16,4,0,PI*2,0,PI*.42);top.scale(1,.74,1);top.translate(.05,.74,0)
 const panel=(f,p,i)=>{const j=i-i%3,a=Math.atan2(p.getZ(j)+p.getZ(j+1)+p.getZ(j+2),p.getX(j)+p.getX(j+1)+p.getX(j+2)),v=Math.floor((a+PI)/(PI/4))%2?1:.8;return [v,v,v]}
 brollies=many(painted([[top,panel],[new T.CylinderGeometry(.016,.016,1.34,5).translate(0,.51,0),.2],[new T.SphereGeometry(.03,6,4).translate(.03,1.18,0),.3],[new T.SphereGeometry(.034,6,4).translate(0,-.16,0),.24]]),lifeMax)
 const wrap=new T.TorusGeometry(.175,.07,6,12);wrap.rotateX(PI/2);wrap.scale(1.08,1,.95)
 scarves=many(painted([[wrap,1],[new T.BoxGeometry(.1,.34,.045).rotateX(-.1).rotateZ(.1).translate(.075,-.2,.225),.9],[new T.BoxGeometry(.1,.05,.05).rotateX(-.1).rotateZ(.1).translate(.093,-.365,.24),1.25]]),lifeMax)
 nearFlies=worldDots(60,()=>[0,0,0],flies.material.vertexShader.slice(inWorld.length),flies.material.fragmentShader.slice(inWorld.length));nearFlies.material.blending=T.CustomBlending;nearFlies.material.blendSrc=nearFlies.material.blendDst=T.OneFactor
}
// Where a body part is within the town, without redoing everything above the town.
function inTown(o,out){
 o.updateMatrix();out.copy(o.matrix);let p=o.parent
 for(;p&&p!==town;p=p.parent){p.updateMatrix();out.premultiply(p.matrix)}
 return p?out:out.premultiply(lifeOut)
}
function noticeWeather(people,t){
 if(!brollies){if(!fall)return;makeLife()}
 const dt=min(.1,max(0,real-lifeReal)),on=!!skin&&!room&&town.visible;lifeReal=real
 let up=0,warm=0,lit=0
 if(on)lifeOut.copy(town.matrixWorld).invert()
 const cold=airAim.warmth!=null&&(air.pack>.2||airAim.warmth<5),firefly=(season?.fireflies||0)>.3&&darkness>.5&&air.rain<.05
 if(on)for(const c of people){
  const a=c.state,h=c.h
  if(!a||a.room!=null||!h?.arms||!h.upper)continue
  const q=spread((c.id??0)+3,12.9898),r=spread((c.id??0)+3,39.346)
  const riding=!!h.ride?.root?.visible,busy=riding||!!a.cue||a.boat||a.weekSlot!=null||a.volunteer!=null||a.call||a.greeting||a.surprise||a.practice||a.sharedSkill||a.programme||a.project!=null||a.stop===arcadeStop||a.stop===launchStop||sceneVisit?.b&&(c===sceneVisit.a||c===sceneVisit.b)
  const easy=!busy&&mild.includes(a.action),still=easy&&alone.includes(a.action)&&!a.partnerId&&(!a.caption||/^Taking (in the view|a breather)$/.test(a.caption))
  // Umbrellas go up a few at a time, and one person in five likes the rain.
  const wants=easy&&q<.8&&air.rain>.04+.14*r?1:0
  c.brolly=reduced||c.brolly==null?wants:mix(c.brolly,wants,1-Math.exp(-dt*3.2))
  if(c.brolly>.03&&up<lifeMax){
   if(c.simple){
    const s=h.obj.scale.y,y=a.action==='picnic'?.62:1.32
    lifeAt.position.set(a.x+.18*s*cos(a.a||0),a.y+y*s,a.z);lifeAt.rotation.set(.06,(a.a||0)+q*6,.08);lifeAt.scale.setScalar(s*c.brolly);lifeAt.updateMatrix();lifeM.copy(lifeAt.matrix)
   }else{
    reachArm(h.arms[0],V(-.21,.33,.33),V(-1,-1,-.2))
    const sway=reduced?0:.05*sin(t*1.7+q*9)
    lifeAt.position.set(-.21,.36,.35);lifeAt.rotation.set(-.42+sway*.5-.06*air.wind,0,-.13+sway);lifeAt.scale.set(c.brolly,.35+.65*c.brolly,c.brolly);lifeAt.updateMatrix();lifeM.multiplyMatrices(inTown(h.upper,lifeN),lifeAt.matrix)
   }
   brollies.setMatrixAt(up,lifeM);brollies.setColorAt(up++,lifeTint.set(brollyColours[Math.floor(r*brollyColours.length)]))
  }
  if(cold&&!c.simple&&r<.62&&warm<lifeMax){
   lifeAt.position.set(0,h.head.position.y-.2,.012);lifeAt.rotation.set(.08,q<.5?0:.5,0);lifeAt.scale.setScalar(1);lifeAt.updateMatrix()
   lifeM.multiplyMatrices(inTown(h.upper,lifeN),lifeAt.matrix)
   scarves.setMatrixAt(warm,lifeM);scarves.setColorAt(warm++,lifeTint.set(scarfColours[Math.floor(q*scarfColours.length)]))
  }
  if(a.caption==='Sunbathing'){if(air.pack>.35)a.caption='Making snow angels';else if(air.rain>.08)a.caption='Listening to the rain'}
  if(!still)continue
  // Now and then, for a few seconds, someone on their own looks up.
  const turn=(t/26+q*7)%1,f=reduced?1:curve(turn/.06)*curve((.42-turn)/.06)
  if(f<=0)continue
  // Each has its own gesture, and turns so the gesture can be seen.
  const look=(word,x,move)=>{
   a.caption=word
   if(c.simple)return
   const face=(move==='point'?PI-.7:.25)+(r-.5)*.9,now=h.obj.rotation.y
   h.obj.rotation.y=now+f*Math.atan2(sin(face-now),cos(face-now))
   h.head.rotation.x-=x*f;h.head.rotation.y+=.2*f*sin(t*.5+q*9)
   const w=reduced?0:t,to={
    // Both palms up and out.
    palms:k=>[V(k*(.4+.03*sin(w*1.3+k)),.56+.04*sin(w*1.1+k*2),.3),V(k*.6,-1,-.1)],
    // One arm high, following something across the sky.
    point:k=>k>0?[V(.34+.05*sin(w*.6),1.02,.42),V(1,-.6,-.2)]:null,
    // One hand up to catch what drifts by, the other waiting below.
    reach:k=>k>0?[V(.36+.07*sin(w*1.1),.96+.06*sin(w*1.7),.3),V(1,-.5,-.2)]:[V(-.28,.42,.36),V(-1,-1,-.1)],
    // Hands cupped in front, holding a light.
    cup:k=>[V(k*.07,.5+.02*sin(w*1.2),.42),V(k,-1,-.1)]
   }[move]
   h.arms.forEach((m,j)=>{const goal=to(j*2-1);if(!goal)return;const s=m.shoulder.quaternion.clone(),e=m.elbow.quaternion.clone();reachArm(m,...goal);m.shoulder.quaternion.copy(s.slerp(m.shoulder.quaternion,f));m.elbow.quaternion.copy(e.slerp(m.elbow.quaternion,f))})
  }
  if(air.snow>.08)look('Catching snowflakes',.42,q<.5?'palms':'reach')
  else if(air.rain>.12&&c.brolly<.1)look('Enjoying the rain',.4,'palms')
  else if(air.rainbow>.3&&darkness<.3)look('Admiring the rainbow',.25,'point')
  else if(firefly){
   const cup=q<.5;look('Watching the fireflies',cup?-.12:.2,cup?'cup':'reach')
   if(!c.simple)for(let i=0;i<5&&lit<60;i++,lit++){
    // One rests in cupped hands, the rest wander round.
    const p=t*(.5+.13*i)+i*2.1+q*9,s=h.obj.scale.y,face=h.obj.rotation.y
    if(cup&&!i)nearFlies.geometry.attributes.position.setXYZ(lit,a.x+.5*s*sin(face),a.y+1.18*s,a.z+.5*s*cos(face))
    else nearFlies.geometry.attributes.position.setXYZ(lit,a.x+.85*sin(p),a.y+1.45+.45*sin(p*1.7+i),a.z+.45+.5*cos(p*.8))
   }
  }else if((season?.bloom||0)>.45&&air.rain<.05)look('Watching the petals fall',.3,'reach')
  else if((season?.falling?.kind==='leaf')&&season.falling.amount>.45&&air.rain<.05)look('Watching the leaves fall',.3,'reach')
 }
 for(const [m,n] of [[brollies,up],[scarves,warm]]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
 nearFlies.visible=lit>0;nearFlies.material.uniforms.amount.value=1
 if(lit){nearFlies.geometry.setDrawRange(0,lit);nearFlies.geometry.attributes.position.needsUpdate=true}
}
