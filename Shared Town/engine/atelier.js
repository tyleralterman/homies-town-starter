// Member sculptures are inert, finite parts. Fit each collection into its own envelope.
function sculpture(parent,parts,unit,span,base=false){
 if(!parts?.length)return
 const g=new T.Group()
 for(const [kind,c,x,y,z,w,h,d,angle,pair] of parts)for(const s of pair?[-1,1]:[1]){
  const q=group(g,x*s,y,z);q.rotation.z=s*angle*PI/180
  q.scale.set(w,h,d)
  if(kind==='oval')ball(q,c,0,0,0,.5)
  else if(kind==='ring')ring(q,c,0,0,0,.43,.07)
  else if(kind==='box')box(q,c,0,0,0,1,1,1)
  else tube(q,c,0,0,0,.5,1,kind==='cone'?0:.5,12)
 }
 const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(V(0,0,0)),center=bounds.getCenter(V(0,0,0))
 let factor=unit
 if(base){
  factor=Math.min(...size.toArray().map((n,i)=>span[i]/n))
  g.position.copy(center).multiplyScalar(-factor)
  if(base==='ground')g.position.y=-bounds.min.y*factor
  if(base==='below')g.position.y=-bounds.max.y*factor
 }else factor=Math.min(unit,...size.toArray().map((n,i)=>span[i]/(n+2*abs(center.toArray()[i]))))
 g.scale.setScalar(factor);parent.add(g)
 return g
}
function costumeHead(p,s){
 const c=s.maskColor,m=s.mask,light=new T.Color(c).lerp(new T.Color('#fff6c4'),.45)
 p.clear()
 if(m==='devil'){
  ball(p,c,0,.025,0,.275,.244,.236)
  ball(p,c,0,-.092,.022,.213,.192,.194)
  for(const k of [-1,1]){
   const ear=group(p,.254*k,-.006,-.013)
   ear.rotation.z=-k*1.01
   tube(ear,c,0,.062,0,.088,.216,0,8)
   ball(ear,'#99212e',0,.053,.046,.034,.071,.017)
   const horn=group(p,k*.169,.177,-.036)
   horn.rotation.z=-k*.46
   tube(horn,'#44192e',0,.068,0,.095,.17,.069,10)
   tube(horn,'#76233c',0,.109,0,.086,.027,.082,10)
   const tip=group(horn,-k*.001,.15,0)
   tip.rotation.z=k*.59
   tube(tip,'#27192e',0,.069,0,.071,.156,.038,10)
   tube(tip,'#ffc261',-k*.021,.192,0,.041,.106,0,10).rotation.z=k*.4
  }
  return
 }
 if(m==='helmet'||m==='galaxy')return spaceHead(p,m)
 if(m==='custom'&&s.headArt?.length)return sculpture(p,s.headArt,.037,[.69,.68,.74],true)
 if(m==='robot'){
  box(p,c,0,0,0,.55,.49,.45,.09)
  box(p,'#164659',0,0,.207,.48,.29,.095,.045)
  for(const k of [-1,1])ball(p,gold,k*.29,0,0,.051,.092,.091)
  tube(p,ink,0,.31,0,.012,.16);ball(p,gold,0,.407,0,.044)
  return
 }
 ball(p,c,0,0,0,.287,.265,.271)
 if(m==='dragon'||m==='lizard'||m==='frog'){
  const frog=m==='frog'
  ball(p,light,0,-.134,.13,.251,.113,frog?.179:.321)
  ball(p,c,0,-.063,.168,.269,.137,frog?.161:.297)
  for(const k of [-1,1]){
   ball(p,c,k*.173,.103,.078,.138,.15,.164)
   for(let i=0;i<3;i++)ball(p,light,k*(.292-i*.023),.068-i*.069,.046+i*.086,.021,.023,.022)
   if(m==='dragon')tube(p,gold,.174*k,.274,-.06,.076,.36,0,9).rotation.z=-k*.38
  }
  if(!frog)for(let i=0;i<5;i++){
   const a=i*.51
   tube(p,i%2?'#f79244':'#ffbf53',0,.284*cos(a),-.287*sin(a),.079,.172,0,7).rotation.x=-a
  }
 }else for(const k of [-1,1]){
  const ear=group(p,k*.166,.19,-.034);ear.rotation.z=-k*(m==='rabbit'?.22:.37)
  if(m==='rabbit'){
   ball(ear,c,0,.17,0,.094,.26,.08);ball(ear,'#ecaaa1',0,.19,.039,.065,.21,.053)
  }else{
   tube(ear,c,0,.086,0,.139,.34,0,8)
   tube(ear,'#ecaaa1',0,.09,.053,.083,.22,0,8)
   if(m==='fox')ball(p,light,k*.147,-.107,.107,.172,.113,.148).rotation.z=k*.42
  }
 }
}
function addRegalia(h,s){
 const {head,upper}=h,c=s.metal||gold,b=s.backColor,hat=s.hatColor
 const mask=s.mask&&s.mask!=='human'
 if(s.mask==='devil'){
  const tail=group(h.obj,0,.88,-.12)
  const curve=new T.CatmullRomCurve3([V(0,0,0),V(-.3,-.23,-.21),V(-.65,-.06,-.23),V(-.61,.26,-.19)])
  geo(tail,new T.TubeGeometry(curve,17,.027,7,false),s.maskColor,0,0,0)
  tube(tail,s.maskColor,-.58,.314,-.19,.108,.209,0,3).rotation.z=-.33
 }
 if(s.aura==='flames'){
  // Independent tongue, core and rising ember for each point around the silhouette.
  h.flames=Array.from({length:13},(_,i)=>{
   const theta=i*2.4,x=.415*cos(theta),z=.285*sin(theta)
   const plume=group(h.obj,x,.35+(i%4)*.34,z)
   const tongue=tube(plume,'#fb4415',0,.142,0,.099,.34,0,6)
   const core=tube(plume,'#ffbb23',0,.071,.027,.076,.224,0,7)
   ball(plume,'#fe6313',0,.048,0,.094,.104,.084)
   ball(plume,'#ffdf41',0,.053,.065,.058,.088,.04)
   const spark=ball(plume,'#ffd553',0,.37,0,.023,.041,.02)
   return {plume,tongue,core,spark}
  })
 }
 if(s.hat==='headphones'){
  ring(head,hat,0,.072,0,.302,.024)
  for(const k of [-1,1]){
   ball(head,hat,k*.282,0,0,.067,.132,.131);ball(head,c,k*.342,0,0,.02,.082,.08)
  }
 }else if(s.hat==='crown'){
  tube(head,c,0,.276,0,.259,.118,.283)
  for(let i=0;i<8;i++){
   const g=group(head,.244*cos(i*PI/4),.367,.244*sin(i*PI/4))
   tube(g,c,0,0,0,.085,.164,0,6);ball(g,hat,0,.082,0,.028)
  }
 }else if(s.hat==='wizard'){
  tube(head,hat,0,.226,0,.434,.042);tube(head,hat,0,.497,0,.279,.54,.022).rotation.z=.13
  tube(head,c,0,.286,0,.263,.059,.226)
  ball(head,c,-.04,.768,0,.052)
 }else if(s.hat&&s.hat!=='none')millinery(group(head,0,.058,0),s.hat,hat,c)
 if(s.glasses){
  const f=s.frames,z=mask?.308:.224
  box(head,c,0,.006,z,.108,.022,.026)
  for(const k of [-1,1]){
   const a=group(head,k*.114,0,z)
   line(head,c,[k*.207,.005,z],[k*.211,.02,-.032],.01)
   if(f==='square'||f==='visor'||f==='sunglasses'){
    box(a,c,0,0,0,.219,.162,.036,.026)
    box(a,f==='square'?s.skin:'#20304b',0,0,.017,.184,.129,.022,.01)
    if(f==='visor')box(head,'#174e68',0,0,z+.025,.451,.128,.022)
   }else{
    const lens=ring(a,c,0,0,0,.099,.014)
    if(f==='cat-eye'){a.rotation.z=k*.42;lens.scale.set(1.14,.76,1)}
    if(f==='oval')lens.scale.y=.65
    if(f==='aviator'){ball(a,'#20304b',0,0,0,.092,.096,.011);box(head,c,0,.062,z,.093,.012,.02)}
   }
  }
 }
 for(const k of [-1,1]){
  const e=group(head,k*(mask?.292:.226),-.081,.05)
  if(s.earrings==='hoops')ring(e,c,0,-.061,0,.069,.013)
  if(s.earrings==='studs')ball(e,c,0,0,0,.037)
  if(s.earrings==='drops'){tube(e,c,0,-.06,0,.012,.126);ball(e,c,0,-.139,0,.039,.064,.04)}
  if(s.earrings==='stars')for(let i=0;i<3;i++)box(e,c,0,-.05,0,.024,.123,.022).rotation.z=i*PI/3
 }
 if(s.neckwear==='pendant'||s.neckwear==='pearls'){
  for(let i=-8;i<=8;i++)ball(upper,c,i*.021,.429+.17*(i/8)**2,.236-.084*(i/8)**2,s.neckwear==='pearls'?.021:.013)
  if(s.neckwear==='pendant')box(upper,c,0,.386,.24,.071,.071,.027).rotation.z=PI/4
 }else if(s.neckwear==='bow'){
  for(const k of [-1,1])ball(upper,c,k*.075,.562,.206,.083,.066,.041).rotation.z=k*.32
  ball(upper,hat,0,.562,.233,.044)
 }else if(s.neckwear==='scarf'){
  ring(upper,hat,0,.602,0,.2,.058,true)
  box(upper,hat,.119,.422,.225,.11,.384,.041).rotation.z=.19
 }
 if(s.back==='pack')box(upper,b,0,.327,-.249,.448,.55,.199,.069)
 else if(s.back==='cape')silk(upper,b,[[.61,.253,.127,0,-.098],[.13,.341,.079,0,-.27],[-.49,.524,.115,0,-.427]],0,.055)
 else if(s.back&&s.back!=='none'){
  h.wings=[-1,1].map(k=>{
   const g=group(upper,0,.365,-.21)
   for(let j=0;j<(s.back==='angel'?6:2);j++){
    const a=group(g,k*.048,0,0);a.rotation.z=k*(-.74-j*(s.back==='angel'?.22:.98))
    ball(a,b,0,.381,0,s.back==='angel'?.107:.185,.452-j*.037,.048)
    ball(a,c,0,.522,.035,.047,.133,.022)
    if(s.back==='bat')tube(a,b,0,.652,0,.117,.438,0,6)
   }
   return g
  })
 }
 sculpture(head,s.hatArt,.036,[1.16,1.42,1.1])
 sculpture(group(upper,0,.327,0),s.bodyArt,.042,[1.8,1.66,1.25])
}
function dreamRide(h,t,y){
 const s=h.studio
 if(!h.ride){
  const root=group(h.obj),c=s.rideColor,glints=[]
  const vehicle=s.sculpt?.filter(part=>part[0]==='ride')
  if(vehicle?.length)relief(group(root,0,-.325,0),vehicle[0][1],1.6,.65,.77)
  else if(s.craft==='custom')sculpture(root,s.rideArt,.075,[1.53,.64,1.9],'below')
  else if(s.craft==='cloud'){
   for(let i=0;i<7;i++)ball(root,c,.364*cos(i*2.4),-.181,.414*sin(i*2.4),.343,.21,.34)
   ball(root,milk,0,-.239,0,.623,.135,.607)
  }else if(s.craft==='carpet'){
   box(root,c,0,-.047,0,.93,.053,1.456)
   for(const k of [-1,1]){
    box(root,gold,k*.413,-.016,0,.047,.014,1.456)
    for(let i=-5;i<=5;i++)box(root,gold,i*.078,-.062,k*.79,.024,.021,.14)
   }
  }else if(s.craft==='mushroom'){
   ball(root,c,0,-.217,0,.618,.24,.618)
   tube(root,milk,0,-.431,0,.173,.286,.244)
   for(let i=0;i<9;i++)ball(root,milk,.437*cos(i*.7),-.065,.437*sin(i*.7),.071,.031,.071)
  }else if(s.craft==='saucer'){
   ball(root,c,0,-.131,0,.707,.153,.699)
   ring(root,gold,0,-.131,0,.692,.031,true)
  }else{
   ball(root,c,0,-.164,0,.422,.195,.541)
   for(let i=-1;i<=1;i++)ball(root,i?gold:'#ff7349',i*.155,-.149,-.441,.113,.102,.563)
  }
  if(s.trail!=='none')for(let i=0;i<8;i++){
   const q=group(root);glints.push(q)
   if(s.trail==='bubbles')ring(q,'#9bf2ff',0,0,0,.074,.012)
   else if(s.trail==='petals')ball(q,i%2?'#ff828f':'#ffcb98',0,0,0,.038,.1,.021)
   else for(const k of [-1,1])ball(q,gold,0,0,0,.022,.112,.023).rotation.z=k*PI/4
  }
  h.ride={root,glints}
 }
 const {root,glints}=h.ride,beat=sin(t*3.7),lift=s.pace==='bounce'?.45*abs(sin(t*4)):.09*beat
 root.visible=true
 h.obj.position.y=y+h.obj.scale.y*((s.craft==='carpet'?.24:s.craft==='custom'||s.craft==='mushroom'?.7:.46)+lift)
 root.rotation.y=s.pace==='spin'?t*2:0
 h.upper.rotation.z=.1*beat
 for(let i=0;i<2;i++){
  const k=i*2-1,l=h.legs[i]
  l.rotation.set(0,0,k*.076)
  l.parts.knee.rotation.set(0,0,0);l.parts.foot.rotation.set(0,0,0)
  h.arms[i].shoulder.rotation.set(-.16,0,k*((s.pace==='surf'?1.14:.64)+.157*beat))
  h.arms[i].elbow.rotation.x=-.25
 }
 glints.forEach((o,i)=>{
  const u=(t*.85+i/8)%1
  o.position.set(.394*sin(i*7+u),-.134+.155*cos(i+u*4),-.273-1.16*u)
  o.rotation.z=t+i;o.scale.setScalar(sin(u*PI))
 })
}
function houseGarden(p,s,top){
 const c=s.trimColor||milk
 if(s.shape!=='custom')sculpture(p,s.houseArt,.205,[5,12,5])
 const tip=group(p,0,top,0)
 if(s.finial==='star')for(let i=0;i<4;i++)box(tip,gold,0,.26,0,.087,.77,.091).rotation.z=i*PI/4
 if(s.finial==='moon')ring(tip,gold,0,.256,0,.316,.094)
 if(s.finial==='spire')tube(tip,gold,0,.28,0,.132,.91,0,9)
 if(s.finial==='flag'||s.finial==='weathervane'){
  tube(tip,c,0,.273,0,.028,1.06)
  if(s.finial==='flag')box(tip,'#eb5d52',.268,.626,0,.53,.343,.057)
  else{box(tip,gold,0,.59,0,.916,.057,.069);tube(tip,gold,.406,.59,0,.132,.28,0,5).rotation.z=-PI/2}
 }
 for(const k of [-1,1]){
  const g=group(p,k*1.57,0,1.49)
  if(s.grounds==='roses'){
   ball(g,'#397559',0,.22,0,.653,.423,.429)
   for(let i=0;i<6;i++)ball(g,i%2?'#e65067':'#ffa68c',.497*cos(i),.45+.083*sin(i*3),.282*sin(i),.129)
  }else if(s.grounds==='pond'&&k===1){
   ball(g,c,0,.034,0,.66,.079,.556);ball(g,'#56bcb4',0,.086,0,.543,.064,.446)
   ball(g,'#fc98ab',.23,.163,.081,.116,.07,.097)
  }else if(s.grounds==='pines'){
   tube(g,'#8d5535',0,.32,0,.081,.64)
   for(let i=0;i<3;i++)tube(g,['#236356','#358065','#57a165'][i],0,.73+i*.412,0,.54-i*.091,1,0,9)
  }else if(s.grounds==='lanterns'){
   tube(g,ink,0,.469,0,.041,.94);ball(g,hot('#ffb437'),0,1.1,0,.168,.246,.168);tube(g,ink,0,1.344,0,.218,.136,0)
  }
 }
 addPiece(p,s.garden,-1.16,0,2.16)?.scale.setScalar(.68)
}
function fancyHouse(p,s){
 const {shape:f,paint:c,roof:r,trimColor:t=milk}=s,glass='#235268'
 let top=4.36,z=1.53,w=1
 if(f==='shell'){
  ball(p,c,0,1.4,0,1.83,1.592,1.526)
  const shell=group(p,0,2.65,0)
  ball(shell,r,0,0,0,2.052,1.922,1.621)
  for(let i=0;i<15;i++){
   const g=group(shell);g.rotation.z=i*tau/15
   ball(g,r,0,1.278,.117,.42,.78,1.114)
  }
  const coil=[]
  for(let i=0;i<=72;i++){
   const a=i*.15,d=.12+i*.024
   coil.push([d*cos(a),d*sin(a),1.64*Math.sqrt(1-(d/2.08)**2)])
  }
  path(shell,t,coil,.092);ball(shell,gold,...coil[0],.161)
  top=4.69;w=1.04;z=1.48
 }else if(f==='custom'){
  const built=sculpture(p,s.houseArt,.21,[4.32,5.47,4.26],'ground')
  const bounds=new T.Box3().setFromObject(built.clone())
  top=bounds.max.y;z=bounds.max.z+.014
  w=Math.min(1,bounds.max.x*.61)
 }else if(f==='mushroom'){
  tube(p,c,0,1.246,0,1.487,2.49,1.227)
  tube(p,t,0,2.451,0,1.812,.217,2.12)
  ball(p,r,0,2.78,0,2.194,1.502,2.136)
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
   const a=i*tau/9+j*.34,g=group(p);g.rotation.y=a
   ball(g,t,0,3.24+j*.694,2.044-j*.669,.193+j*.054,.182,.074).rotation.x=-.27-j*.61
  }
  z=1.41;w=.89;top=4.28
 }else if(f==='lighthouse'){
  for(let i=0;i<5;i++)tube(p,i%2?t:c,0,.38+i*.76,0,1.47-i*.122,.76,1.348-i*.122)
  tube(p,r,0,3.848,0,1.192,.151)
  tube(p,'#ffca70',0,4.352,0,.782,.962)
  for(let i=0;i<8;i++)tube(p,r,.762*cos(i*PI/4),4.352,.762*sin(i*PI/4),.048,.974)
  tube(p,r,0,5.163,0,1.161,.793,0)
  z=1.39;w=.84;top=5.56
 }else if(f==='castle'){
  box(p,c,0,1.49,0,3,2.98,2.62)
  for(const k of [-1,1]){
   tube(p,c,1.353*k,1.866,0,.631,3.732)
   tube(p,t,1.353*k,3.735,0,.683,.234)
   tube(p,r,1.353*k,4.448,0,.809,1.395,0)
   ball(p,gold,k*1.353,5.149,0,.116)
   box(p,glass,k*1.353,3.186,.639,.18,.469,.036)
  }
  for(let i=-2;i<=2;i++)box(p,t,i*.571,3.053,1.153,.311,.456,.321)
  z=1.34;top=3.28
 }else if(f==='greenhouse'){
  box(p,c,0,1.196,0,3.58,2.392,2.913)
  ball(p,r,0,2.328,0,1.819,1.586,1.471)
  for(let i=-3;i<=3;i++){
   const a=i*.493
   box(p,t,a,1.22,1.478,.067,2.44,.084)
   const g=ring(p,t,a,2.329,0,1.5,.036)
   g.rotation.y=PI/2;g.scale.set(.99,1.058,1).multiplyScalar(Math.sqrt(1-(a/1.83)**2))
  }
  box(p,t,0,2.32,1.473,3.73,.11,.121);top=3.91
 }else if(f==='pagoda'){
  for(let j=0;j<3;j++){
   const g=group(p,0,j?2.32+(j-1)*1.17:0,0)
   const h=j?1.17:2.32
   box(g,c,0,h/2,0,3-j*.57,h,3-j*.57)
   for(const k of [-1,1])box(g,t,k*(1.44-j*.279),h/2,1.5-j*.285,.121,h,.13)
   tube(g,r,0,h+.235,0,2.78-j*.46,.639,j===2?0:1.529-j*.31,4).rotation.y=PI/4
  }
  top=5.18
 }else{
  const h=f==='tower'?4.3:2.88
  box(p,c,0,h/2,0,3.25,h,3)
  if(f==='dome')ball(p,r,0,h,0,1.91,1.65,1.87)
  else if(f==='shop'){
   box(p,r,0,h,0,3.64,.35,3.33)
   for(let i=-5;i<=5;i++)box(p,i%2?r:t,i*.31,2.35,1.94,.32,.16,1.1).rotation.x=.22
  }else for(const k of [-1,1]){
   box(p,r,k*.83,h+.55,0,2.35,.21,3.57).rotation.z=-k*.65
   for(let j=0;j<7;j++){const n=1-(j+.5)/7;box(p,c,k*(1-n)*1.63,h+n*.61,0,.24,n*1.22,3)}
  }
  top=h+(f==='shop'?.2:f==='dome'?1.65:1.3)
 }
 for(const k of [-1,1]){
  const g=group(p,w*k,1.29,z)
  if(['lighthouse','mushroom'].includes(f)){g.position.z-=.288;g.rotation.y=k*.64}
  if(s.windows==='round'){
   ball(g,glass,0,0,0,.372,.372,.064);ring(g,t,0,0,.048,.367,.057)
  }else{
   if(s.windows==='diamond')g.rotation.z=PI/4
   box(g,t,0,0,0,.654,.778,.127);box(g,glass,0,0,.07,.511,.628,.052)
   if(s.windows==='arched'){
    ball(g,t,0,.344,0,.326,.32,.06);ball(g,glass,0,.344,.065,.261,.268,.041)
   }
  }
  box(g,t,0,0,.104,.043,.703,.034);box(g,t,0,0,.105,.606,.04,.038)
 }
 const door=group(p,0,0,z+.085)
 for(let i=0;i<2;i++){
  const col=i?'#75402f':t
  box(door,col,0,.768,i*.077,.937-i*.16,1.536,.118)
  ball(door,col,0,1.53,i*.077,.469-i*.08,.416-i*.085,.059)
 }
 ball(door,gold,.207,.852,.165,.064)
 box(door,t,0,.073,.219,1.18,.148,.529)
 houseGarden(p,s,top)
}

// Lower body fittings keep their own local joints, independent of the travel rig.
function fitLegs(h,s){
 const wheels=s.legs==='wheels',parts=[],base=group(h.obj)
 for(const leg of h.legs)leg.visible=false
 ball(base,ink,0,.811,0,.248,.14,.21)
 for(const k of [-1,1]){
  if(wheels){
   const x=k*.227
   line(base,'#648095',[k*.11,.84,0],[x,.303,0],.095,.065)
   box(base,milk,x,.552,.032,.18,.25,.16,.04)
   const hub=group(base,x,.249,0)
   hub.rotation.y=PI/2
   ring(hub,'#1c2943',0,0,0,.18,.072)
   for(const side of [-1,1]){
    ring(hub,'#35dfde',0,0,side*.065,.157,.017)
    ball(hub,gold,0,0,side*.073,.067,.067,.03)
   }
   for(let i=0;i<3;i++)box(hub,milk,0,0,0,.332,.03,.057).rotation.z=PI*i/3
   parts.push(hub)
  }else for(let i=0;i<4;i++){
   const joint=group(base,.12*k,.76,(i-1.5)*.076),d=(i-1.5)*.31
   const knee=[(.42-.14*Math.abs(d))*k,.04,d],toe=[.58*k,-.722,d*1.24]
   line(joint,'#465873',[0,0,0],knee,.06,.044)
   line(joint,'#25334b',knee,toe,.059,.018)
   ball(joint,gold,...knee,.066)
   ball(joint,'#539ea9',...toe,.046)
   parts.push(joint)
  }
 }
 h.lowerMotion=(step,move,sit)=>{
  base.position.y=sit?.38:0
  base.scale.y=sit?.53:1
  parts.forEach((p,i)=>{
   if(wheels)p.rotation.z=step
   else{
    const phase=step+i*PI+(i>=4?PI:0)
    p.position.y=.76+(move?.145*Math.max(0,sin(phase)):0)
    p.rotation.x=move?.16*cos(phase):0
   }
  })
 }
}
function spaceHead(p,m){
 if(m==='devil'){
  ball(p,c,0,.025,0,.275,.244,.236)
  ball(p,c,0,-.092,.022,.213,.192,.194)
  for(const k of [-1,1]){
   const ear=group(p,.254*k,-.006,-.013)
   ear.rotation.z=-k*1.01
   tube(ear,c,0,.062,0,.088,.216,0,8)
   ball(ear,'#99212e',0,.053,.046,.034,.071,.017)
   const horn=group(p,k*.169,.177,-.036)
   horn.rotation.z=-k*.46
   tube(horn,'#44192e',0,.068,0,.095,.17,.069,10)
   tube(horn,'#76233c',0,.109,0,.086,.027,.082,10)
   const tip=group(horn,-k*.001,.15,0)
   tip.rotation.z=k*.59
   tube(tip,'#27192e',0,.069,0,.071,.156,.038,10)
   tube(tip,'#ffc261',-k*.021,.192,0,.041,.106,0,10).rotation.z=k*.4
  }
  return
 }
 if(m==='helmet'){
  ball(p,milk,0,.013,-.018,.366,.366,.352)
  ball(p,'#123451',0,.012,.104,.328,.295,.31)
  ring(p,gold,0,.012,.19,.307,.024).scale.y=.92
  path(p,'#91eff9',[[-.213,.133,.292],[-.158,.186,.304],[-.065,.218,.315]],.021)
  ball(p,milk,.135,.143,.35,.019)
  for(const k of [-1,1]){
   ball(p,'#506289',.339*k,.012,0,.063,.147,.146)
   ball(p,'#ffa733',.39*k,.012,0,.038,.089,.085)
  }
  tube(p,'#395766',0,-.284,0,.253,.088)
  ring(p,gold,0,-.25,0,.262,.018,true)
 }else{
  ball(p,'#241456',0,0,0,.315,.316,.312)
  const g=group(p);g.rotation.z=.48
  for(const k of [-1,1]){
   const pts=[]
   for(let i=0;i<26;i++){
    const r=.012+i*.011,a=i*.174
    pts.push([k*r*cos(a),k*r*sin(a)*.67,Math.sqrt(.32**2-r*r*(1-.55*sin(a)**2))])
   }
   path(g,k>0?'#6cdaff':'#cf88ff',pts,.019)
  }
  ball(g,hot('#ffdfa1'),0,0,.319,.041)
  for(let i=0;i<32;i++){
   const y=.3*(i/16-1),r=Math.sqrt(.317**2-y*y)
   ball(g,hot(i%2?'#fff1b4':'#adf8ff'),r*cos(i*2.4),y,r*sin(i*2.4),i%3?.009:.017)
  }
  ring(g,'#c9b6ff',0,0,0,.395,.012).rotation.x=1.33
 }
}
function dogBase(p){
 const fur='#be6937',cream='#ffe1ac',dark='#682e24'
 ball(p,fur,0,1.07,0,1.63,.801,.859)
 for(const k of [-1,1])for(const j of [-1,1]){
  ball(p,fur,k*.927,.596,j*.495,.29,.582,.289)
  ball(p,cream,k*.927-.08,.182,j*.495,.359,.19,.318)
 }
 const head=group(p,-1.42,1.55,.52);head.rotation.y=-.33
 ball(head,fur,0,0,0,.793,.76,.721)
 for(const k of [-1,1]){
  ball(head,dark,k*.69,-.07,.15,.24,.647,.35).rotation.z=k*.29
  ball(head,ink,k*.272,.122,.66,.074)
  ball(head,milk,k*.272-.015,.146,.72,.022)
 }
 ball(head,cream,0,-.203,.643,.464,.312,.375)
 ball(head,ink,0,-.082,.983,.18,.114,.086)
 ball(head,'#ee7976',0,-.457,.83,.127,.162,.054)
 path(p,fur,[[1.32,1.16,0],[1.926,1.446,0],[2.079,1.979,0],[1.896,2.154,0]],.141)
 ball(p,cream,1.891,2.144,0,.167)
 box(p,'#2d5b60',.23,1.744,0,2.804,.165,2.185,.068)
 const base=group(p,.236,1.815,0);base.scale.setScalar(.68)
 return base
}

import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
// Extrude from the same outline at every distance. Faces remain outside the
// object regardless of how thick the model made its core.
function relief(parent,drawing,width,height,depth,ground=false){
 const g=new T.Group()
 let i=0
 try{
  const data=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg">'+drawing+'</svg>')
  for(const path of data.paths){
   const {fill,stroke,strokeWidth}=path.userData.style
   const z=i++*.85
   if(fill&&fill!=='none')for(const shape of SVGLoader.createShapes(path)){
    const slab=new T.ExtrudeGeometry(shape,{depth:1,curveSegments:12,bevelEnabled:false})
    slab.computeBoundingBox()
    const size=slab.boundingBox.getSize(new T.Vector3())
    const thickness=Math.min(150,Math.max(1,Math.min(size.x,size.y)*.9))
    slab.scale(1,1,thickness)
    // Keep fine cutouts visible when a large silhouette is drawn after them.
    const front=z*.26+Math.max(0,10-Math.sqrt(Math.max(0,size.x*size.y))*.22)
    geo(g,slab,fill,0,0,front-thickness)
   }
   if(stroke&&stroke!=='none')for(const sub of path.subPaths){
    const strip=SVGLoader.pointsToStroke(sub.getPoints(6),SVGLoader.getStrokeStyle(Number(strokeWidth)||1,stroke,'round','round'))
    if(strip)geo(g,strip,stroke,0,0,z*.26+11)
   }
  }
 }catch{return}
 if(!g.children.length)return
 const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3())
 if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0))return
 const scale=Math.min(width/size.x,height/size.y)
 g.scale.set(scale,-scale,depth/size.z)
 g.position.set(-mid.x*scale,(ground?bounds.max.y:mid.y)*scale,-mid.z*g.scale.z)
 parent.add(g)
 return g
}
function wearSculpture(h,strokes){
 for(const [joint,art] of strokes){
  if(joint==='head'){
   const holder=new T.Group()
   if(relief(holder,art,.79,.8,.53)){h.head.clear();h.head.add(holder)}
  }
  if(joint==='face')relief(group(h.head,.07,0,.24),art,.36,.32,.1)
  if(joint==='hat')relief(group(h.head,0,.35,0),art,.84,.48,.52)
  if(joint==='chest')relief(group(h.upper,0,.3,.18),art,.48,.6,.14)
  if(joint==='back'){
   const wing=relief(group(h.upper,0,.17,-.21),art,1.64,1.05,.21)
   if(wing&&new T.Box3().setFromObject(wing).getSize(new T.Vector3()).x<1.52)wing.position.x-=.48
  }
  if(joint==='leg')for(const leg of h.legs){
   const {knee,foot}=leg.parts
   const parent=group(leg,0,-.438,0)
   if(!relief(parent,art,.248,.89,.216)){leg.remove(parent);continue}
   for(const mesh of [...leg.children])if(mesh!==parent&&mesh!==knee)leg.remove(mesh)
   for(const mesh of [...knee.children])if(mesh!==foot)knee.remove(mesh)
   foot.clear()
   const span=new T.Box3().setFromObject(parent.children[0]).getSize(new T.Vector3())
   if(span.y>0)parent.scale.y=.885/span.y
  }
 }
}
