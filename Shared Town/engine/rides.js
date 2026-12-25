function hackney(parent,coat){
 const root=group(parent);root.name='Saddle horse'
 const [hide,mane,muzzle]=[
  ['#bb501f','#461d27','#77342c'],['#262538','#100f22','#534459'],['#b4c2cc','#48516c','#68718b'],
  ['#e9ab50','#fff2c5','#855032'],['#f8e6c7','#753922','#c08069'],['#6e3a32','#211534','#291827']
 ][coat]||[new T.Color().setHSL((coat*.618)%1,.38,.45).getStyle(),'#44243b','#643239']
 const leather='#572432',blanket=['#1f8f8c','#d23543','#4564b2'][coat%3],socks='#fff0d6'
 const body=group(root,0,.809,0),legs=[]
 ball(body,hide,0,0,0,.293,.288,.685)
 for(const s of [-1,1]){
  ball(body,hide,0,0,s*.409,.265,.274,.299)
  if(coat===2)for(let i=0;i<7;i++)ball(body,'#e5e9ee',s*(.236+.013*cos(i)),.066+.1*sin(i*2.6),-.434+.132*cos(i*2.87),.032,.039,.052)
 }
 const withers=group(body,0,.016,.438)
 line(withers,hide,[0,.015,0],[0,.61,.284],.261,.145,16)
 for(let i=0;i<7;i++)ball(withers,mane,0,.19+i*.075,-.156+i*.05,.108,.114,.103).rotation.x=.38
 const skull=group(withers,0,.585,.309);skull.rotation.x=.49
 ball(skull,hide,0,0,0,.169,.198,.201)
 line(skull,hide,[0,-.018,.054],[0,-.034,.358],.163,.113,14)
 ball(skull,muzzle,0,-.027,.35,.126,.113,.108)
 if(coat!==1)ball(skull,socks,0,.126,.18,.048,.028,.15).rotation.x=.232
 const forelock=ball(skull,mane,0,.166,.062,.101,.064,.176);forelock.rotation.z=-.31
 const tail=group(body,0,.083,-.64)
 path(tail,mane,[[0,0,0],[0,-.119,-.176],[0,-.463,-.198],[0,-.701,-.341]],.061)
 ball(tail,mane,0,-.374,-.211,.103,.31,.1).rotation.x=.244
 for(const s of [-1,1]){
  line(skull,hide,[s*.085,.103,-.086],[s*.132,.334,-.19],.072,.007)
  ball(skull,ink,s*.147,.033,.093,.033,.045,.048)
  ball(skull,white,s*.174,.053,.106,.011)
  ball(skull,ink,s*.077,.013,.418,.021,.016,.017)
  path(skull,leather,[[s*.09,.176,-.101],[s*.179,-.018,.065],[s*.128,-.07,.298]],.013)
  ball(skull,gold,s*.132,-.07,.298,.025)
  path(body,leather,[[s*.138,.385,1.013],[s*.192,.356,.755],[s*.178,.485,.48],[s*.12,.593,.328]],.014)
  for(const front of [-1,1]){
   const hip=group(body,s*.146,-.027,front*.441)
   const knee=group(hip,0,-.373,0),hoof=group(knee,0,-.329,0)
   tube(hip,hide,0,-.173,0,.056,.36,.11,12)
   ball(knee,hide,0,0,0,.063)
   tube(knee,hide,0,-.147,0,.041,.306,.057,12)
   tube(knee,socks,0,-.288,0,.057,.104,.052)
   box(hoof,'#21182b',0,-.029,.021,.127,.117,.156,.031)
   legs.push({hip,knee,hoof,s,front})
  }
 }
 const bridle=ring(skull,leather,0,-.026,.295,.125,.015);bridle.scale.y=.93
 box(body,blanket,0,.169,-.04,.605,.219,.516,.08)
 box(body,gold,0,.134,-.04,.617,.034,.511,.015)
 box(body,leather,0,.286,-.032,.532,.148,.495,.065)
 for(const s of [-1,1])ball(body,leather,0,.337,s*.19-.028,.243,.079,.056)
 return {root,body,legs,withers,tail}
}
function springToy(parent){
 const root=group(parent);root.name='Pogo'
 const shaft=group(root,0,0,.15)
 tube(shaft,'#cf3141',0,.463,0,.055,.875)
 tube(shaft,'#fcb61e',0,.68,0,.061,.226)
 line(shaft,'#f7af20',[-.27,.898,0],[.27,.898,0],.038)
 for(const s of [-1,1]){
  line(shaft,'#0d4959',[s*.126,.898,0],[s*.297,.898,0],.049)
  box(shaft,'#263345',s*.126,0,0,.244,.051,.203,.018)
  box(shaft,'#ffba28',s*.126,-.028,0,.244,.027,.196)
 }
 const spring=group(shaft)
 tube(spring,'#899fb6',0,-.5,0,.036,1)
 const spiral=Array.from({length:90},(_,i)=>[.076*sin(i*.42),-.027-i*.0099,.076*cos(i*.42)])
 path(spring,'#ffc331',spiral,.019)
 const pad=ball(shaft,'#1c2338',0,-.38,0,.084,.066,.084)
 return {root,shaft,spring,pad}
}
function driftNote(parent){
 const root=group(parent);root.name='Bard glide'
 const glints=[]
 for(let i=0;i<5;i++){
  const g=group(root)
  for(const s of [-1,1])ball(g,hot(i%2?'#ffc757':'#8bfff0',1.35),0,0,0,.017,.072,.017).rotation.z=s*.785
  glints.push(g)
 }
 return {root,glints}
}
function ridePose(h,t,go,y,gait){
 const {obj,upper,arms,head,shadow,travelForm:kind}=h
 if(kind==='moonwalk'&&h.coat){
  const g=h.coat.geometry,p=g.attributes.position
  g.userData.hem??=p.array.slice()
  for(let i=0;i<p.count;i++)if(g.userData.hem[3*i+1]<0)p.setY(i,g.userData.hem[3*i+1]*(go?.53:1))
  p.needsUpdate=true
 }
 if(!go){if(h.ride){h.ride.root.visible=false;for(const o of h.ride.extras||[])o.visible=false}return}
 if(kind==='custom')return dreamRide(h,t,y)
 if(!['horse','pogo','glide'].includes(kind))return devicePose(h,t,y,gait)
 const mount=h.ride??=(kind==='horse'?hackney(obj,h.coatIndex):kind==='pogo'?springToy(obj):driftNote(obj))
 mount.root.visible=true
 const elapsed=clamp(t-(mount.last??t))
 mount.last=t
 mount.phase=((mount.phase||0)+elapsed*(kind==='horse'?8.3+gait*1.74:10.6+gait*.86))%tau
 const phase=mount.phase,beat=sin(phase),rebound=cos(2*phase)
 const setHeight=height=>{obj.position.y=y+height*obj.scale.y;mount.root.position.y=-height}
 const grip=(k,x,y,z)=>reachArm(arms[k>0?1:0],V(k*x,y,z),V(k,-1,-.17))
 head.rotation.set(.013+.042*beat,.081*sin(t*1.65),-.03*beat)
 shadow.scale.x=.94
 if(kind==='horse'){
  const {body,legs,tail,withers}=mount
  const bounce=.037*(1-rebound)
  body.position.y=.809+bounce
  tail.rotation.z=.216*sin(phase-.44)
  withers.rotation.x=.08*rebound-.092
  for(const {hip,knee,hoof,s,front} of legs){
   const u=phase+(s===front?0:PI),lift=max(0,sin(u))
   const depth=.212*cos(u),drop=body.position.y-.112-.156*lift
   const stretch=clamp(Math.hypot(depth,drop)/.702)
   const arc=(front>0?1:-1)*Math.acos(stretch)
   hip.rotation.x=-Math.atan2(depth,drop)-arc
   knee.rotation.x=arc*2
   hoof.rotation.x=-hip.rotation.x-knee.rotation.x+.27*lift
  }
  setHeight(.361+bounce+.022*sin(2*phase-.6))
  upper.rotation.set(.126+.044*rebound,.025*beat,.042*beat)
  for(let j=0;j<2;j++){
   const k=j*2-1,l=h.legs[j],{knee,foot}=l.parts
   l.rotation.set(-1.03,0,.67*k,'ZXY');knee.rotation.set(1.33,0,-k*.35)
   foot.rotation.x=-.27;grip(k,.128,.14,.35)
  }
  shadow.scale.set(1.04,1.83,1)
 }else if(kind==='pogo'){
  const {shaft,spring,pad}=mount
  const jump=max(0,beat),squash=max(0,-beat)
  const compression=.37-.193*squash,air=.544*jump+.065*jump*jump
  const height=compression+air-.101-.068*squash
  setHeight(height)
  shaft.position.y=air+compression
  shaft.rotation.z=.089*cos(phase)
  spring.scale.y=compression-.032
  pad.position.y=-compression+.033
  shadow.scale.x=.91-.41*jump
  upper.rotation.set(.083+.213*squash,0,.087*cos(phase))
  for(let j=0;j<2;j++){
   const k=j*2-1,l=h.legs[j],{knee,foot}=l.parts
   l.rotation.set(-.29-.26*squash,0,k*.076);knee.rotation.set(.46+.5*squash,0,-.09*k);foot.rotation.x=-l.rotation.x-knee.rotation.x
   grip(k,.208-.08*cos(phase),.117+.077*squash,.172)
  }
 }else{
  setHeight(.26+.08*sin(3*t)+.029*sin(5*t))
  shadow.scale.x=.79-.065*sin(3*t)
  upper.rotation.set(.08+.035*sin(3*t),.09*sin(2*t),.088*cos(3*t))
  for(let i=0;i<2;i++){
   const k=i*2-1,l=h.legs[i]
   l.rotation.set(.125+k*.157+.052*beat,0,.061*k)
   l.parts.knee.rotation.x=.32+.12*k
   l.parts.foot.rotation.x=.12
   arms[i].shoulder.rotation.set(.15,0,k*(.57+.133*sin(3*t)))
   arms[i].elbow.rotation.set(-.48,0,0)
  }
  mount.glints.forEach((g,i)=>{
   const u=(t*1.35+i*.2)%1
   g.position.set(.21*sin(i*5+u),.38+.141*sin(i+u*4),-.16-.734*u)
   g.scale.setScalar(sin(u*PI));g.rotation.y=t*1.7
  })
 }
}
