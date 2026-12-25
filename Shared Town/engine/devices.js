function tripLabel(k){
 return {leaf:'Leaf surfing',record:'Spinning',roller:'Rolling',moonwalk:'Moonwalking',glide:'Floating',horse:'Riding',selkie:'Flying',pogo:'Bouncing',board:'Hoverboarding',skates:'Skating',drones:'Flying',pointer:'Gliding',solar:'Scooting',speaker:'Floating',pod:'Cruising'}[k]
}
function travelGadget(h,kind){
 const root=group(h.obj),wheels=[],pulses=[],blades=[],extras=[],tyre='#27223a',red='#e44225',yellow='#ffb119',aqua='#149b9e',silver='#c8d1c2',leaf='#1d6359'
 root.name='Homemade '+kind
 const stripe=hot('#bffeff',1.84)
 const wheel=(p,x,y,z,r,colour)=>{
  const axis=group(p,x,y,z)
  tube(axis,tyre,0,0,0,r,r*.61).rotation.z=PI/2
  for(const s of [-1,1]){
   tube(axis,colour,s*r*.32,0,0,r*.67,.014).rotation.z=PI/2
   ball(axis,milk,s*r*.35,.32*r,0,.016)
  }
  wheels.push(axis)
 }
 if(kind==='board'){
  box(root,tyre,0,-.061,0,1.26,.128,.351,.059)
  box(root,red,0,-.003,0,1.28,.061,.368,.024)
  for(const s of [-1,1]){
   box(root,yellow,s*.514,.02,0,.26,.052,.356,.02).rotation.z=.26*s
   tube(root,aqua,s*.419,-.129,0,.163,.071,.14)
   pulses.push(ring(root,stripe,s*.419,-.175,0,.129,.025,true))
   box(root,stripe,0,-.059,s*.176,.8,.027,.014)
  }
  box(root,milk,0,.027,0,.069,.012,.35).rotation.y=.365
 }else if(kind==='skates'){
  for(let i=0;i<2;i++){
   const skate=group(h.legs[i].parts.foot,0,-.1,.061)
   extras.push(skate)
   box(skate,tyre,0,0,0,.166,.051,.347,.019)
   for(const s of [-1,1])for(const k of [-1,1])wheel(skate,.061*s,-.05,.111*k,.058,k===1?yellow:'#ff4194')
   for(let j=0;j<3;j++){
    const m=new T.MeshBasicMaterial({color:['#ff4885','#ffce54','#41fff6'][j],transparent:true,opacity:.81-.13*j,depthWrite:false})
    pulses.push(line(skate,m,[0,-.04,.06],[.02*(j-1),.01+j*.054,-.97+.14*j],.027,.002))
   }
  }
 }else if(kind==='drones'){
  for(const s of [-1,1])for(const q of [-1,1]){
   const d=group(root,s*.531,2.18,q*.37)
   line(root,leaf,[s*.222,1.417,q*.089],[s*.531,2.16,q*.37],.014)
   ball(d,yellow,0,0,0,.146,.103,.14)
   box(d,tyre,0,0,.111,.172,.054,.058,.022)
   ball(d,stripe,0,0,.143,.025)
   tube(d,tyre,0,.103,0,.035,.088)
   const rotor=group(d,0,.151,0)
   box(rotor,tyre,0,0,0,.474,.021,.054,.01)
   ball(rotor,new T.MeshBasicMaterial({color:'#c4ffff',transparent:true,opacity:.31,depthWrite:false}),0,0,0,.24,.01,.24)
   blades.push(rotor)
  }
 }else if(kind==='pointer'){
  const icon=new T.Shape()
  const vertices=[[0,.89],[.51,-.32],[.139,-.18],[.136,-.71],[-.136,-.71],[-.139,-.18],[-.51,-.32]]
  vertices.forEach(([x,z],i)=>i?icon.lineTo(x,-z):icon.moveTo(x,-z));icon.closePath()
  for(const [c,k,y] of [[tyre,1,-.118],[milk,.845,-.048]]){
   const m=geo(root,new T.ExtrudeGeometry(icon,{depth:.071,bevelEnabled:false}),c,0,y,0)
   m.scale.set(k,k,1);m.rotation.x=-PI/2
  }
  for(const s of [-1,1])pulses.push(box(root,hot('#ff8630'),s*.152,.064,.835,.049,.059,.194).rotateY(.72*s))
 }else if(kind==='solar'){
  box(root,aqua,0,-.04,0,.215,.086,.956,.038)
  wheel(root,0,-.037,-.485,.149,yellow);wheel(root,0,-.037,.485,.149,yellow)
  line(root,silver,[0,0,.48],[0,1.193,.319],.033)
  line(root,leaf,[-.271,1.193,.319],[.271,1.193,.319],.041)
  const panel=group(root,0,.718,.47);panel.rotation.x=-.42
  box(panel,yellow,0,0,0,.526,.414,.054,.018)
  for(let i=-1;i<=1;i++)for(const j of [-1,1])box(panel,'#182d69',i*.162,j*.095,.032,.15,.174,.022)
  ball(root,stripe,0,1.06,.398,.056)
 }else if(kind==='speaker'){
  box(root,'#ac5c37',0,-.329,0,.913,.638,.493,.06)
  box(root,tyre,0,-.339,.233,.858,.534,.054,.027)
  for(const s of [-1,1]){
   const g=group(root,.212*s,-.343,.281)
   ring(g,yellow,0,0,0,.176,.019)
   ball(g,'#575479',0,0,0,.149,.149,.039);ball(g,'#27caaf',0,0,.038,.081,.081,.043)
   pulses.push(g)
   for(let i=0;i<3;i++)box(root,tyre,s*.456,-.239-i*.084,0,.021,.032,.28)
  }
  for(let j=0;j<5;j++)pulses.push(box(root,hot('#50ffbd'),-.094+j*.047,-.081,.267,.031,.028,.02))
 }else if(kind==='pod'){
  box(root,tyre,0,.191,0,.932,.287,1.174,.115)
  box(root,'#e87521',0,.386,.021,.964,.338,1.176,.125)
  box(root,leaf,0,.477,-.067,.751,.21,.872,.097)
  box(root,tyre,0,.68,.388,.67,.19,.194,.065)
  for(const s of [-1,1]){
   box(root,yellow,s*.416,.541,0,.129,.173,.748,.052)
   for(const q of [-1,1])wheel(root,s*.49,.162,q*.404,.164,s>0?aqua:red)
   ball(root,stripe,s*.304,.358,.585,.082,.079,.054)
   const pole=group(root,s*.353,.446,-.475)
   line(pole,silver,[0,0,0],[.065*s,.896,0],.023)
   const eye=group(pole,.065*s,.903,0)
   tube(eye,tyre,0,0,0,.091,.134)
   ball(eye,'#ef4733',0,.022,.085,.036)
   blades.push(eye)
  }
  for(let j=0;j<4;j++)box(root,milk,-.119+.081*j,.287,.611,.044,.089,.023)
  ring(root,tyre,0,.829,.35,.174,.023).rotation.x=-.51
 }
 artBoard(kind,root,pulses,blades)
 return {root,wheels,pulses,blades,extras}
}
function devicePose(h,t,y,gait){
 const {travelForm:k,obj,upper,arms,legs,head,shadow}=h
 const r=h.ride??=travelGadget(h,k)
 r.root.visible=true
 for(const o of r.extras)o.visible=true
 const phase=r.phase=((r.phase||0)+clamp(t-(r.last??t))*(5.1+.6*gait))%tau,sway=sin(t*3.41),beat=sin(phase),jump=.5+.5*sin(11.8*t)
 r.last=t
 const height=({moonwalk:-.052+.014*beat*beat,record:.27+.031*sway,leaf:.32+.092*sway,roller:.436,pod:-.246,solar:.2,board:.382+.071*sway,drones:.382+.053*sway,skates:.104,pointer:.35+.068*sway,speaker:.754+.065*jump})[k]
 obj.position.y=y+height*obj.scale.y
 r.root.position.y=k==='pod'?-height:0
 shadow.scale.x=k==='pod'?1.39:.89
 for(const m of r.wheels)m.rotation.x=t*15
 if(k!=='roller')for(const g of r.blades)g.rotation.y=k==='pod'?1.16*sin(t*4.5):t*42
 r.pulses.forEach((g,i)=>{
  if(k==='skates')g.material.opacity=.63+.24*sin(t*7.5+i)
  if(k==='board')g.scale.setScalar(.89+.155*beat)
  if(k==='pointer')g.scale.z=.125+.093*sin(t*6)
  if(k==='speaker'){if(i<2)g.scale.setScalar(.86+.19*jump);else g.scale.y=.015+.053*sin(phase+i)**2}
 })
 upper.rotation.set(.12+.041*sway,0,.061*sway)
 head.rotation.set(-.13,.132*sin(t*2),-.032*sway)
 if(k==='board'){r.root.position.y=.063;obj.rotation.y+=1.19;head.rotation.y=-.88;upper.rotation.y=-.31}
 if(k==='pointer'){r.root.rotation.x=.229+.044*sway;r.root.rotation.y=-.27;r.root.position.y=.042}
 if(k==='drones')r.root.rotation.z=.04*sway
 artPose(k,r,obj,upper,head,t,beat,sway)
 for(let i=0;i<2;i++){
  const l=legs[i],{knee,foot}=l.parts,arm=arms[i],s=2*i-1
  let tilt=-.208,bend=.38,spread=s*.153
  arm.shoulder.rotation.set(.037,0,s*(.33+.12*sway))
  arm.elbow.rotation.set(-.5,0,0)
  if(k==='board'||k==='pointer'){
   arm.shoulder.rotation.z=s*(.91+.14*beat)
   spread=s*(k==='board'?.48:.093)
   if(k==='pointer'){tilt-=s*.143;spread=-s*.044}
  }
  if(k==='skates'){
   const push=max(0,s*beat)
   tilt=.56*push-.31;bend=.44+.46*push;spread=s*(.029+.49*push)
   arm.shoulder.rotation.x=-s*beat*.68;upper.rotation.z=-.197*beat;upper.rotation.x=.31
  }
  if(k==='drones'){tilt=.29*s+.17*beat;bend=.47;arm.shoulder.rotation.z=s*.6}
  if(k==='pod'||k==='solar'){
   const pod=k==='pod'
   tilt=pod?-1.446:s*.354-.146;bend=pod?1.332:.253;spread=s*(pod?.12:.024)
   reachArm(arm,V(s*(pod?.153:.209),pod?.225:.33,pod?.337:.316),V(s,-1,0))
  }
  if(k==='moonwalk'){
   // Rock from a toe stand to a flat backwards slide on alternate beats.
   const toe=.5+.5*s*Math.tanh(3*beat)
   tilt=-.21+s*.399*cos(phase)-.53*toe;bend=.44+.69*toe
   arm.shoulder.rotation.set(.32+s*.46*beat,0,s*(.17+.22*toe))
   arm.elbow.rotation.x=-.51-.47*toe
  }
  if(k==='leaf'||k==='record'){
   tilt=-.19+(k==='leaf'?s*.401:.063*beat);bend=.38+.087*beat;spread=s*(k==='leaf'?.064:.28)
   arm.shoulder.rotation.z=s*(1.1+.26*beat)
   if(k==='record'&&s>0)arm.shoulder.rotation.z+=1.06
  }
  if(k==='roller'){
   spread=s*.248
   if(s>0)reachArm(arm,V(.199,.176,.36),V(1,-1,0))
   else arm.shoulder.rotation.z=-.98+.28*beat
  }
  if(k==='speaker'){
   tilt=-.179-.189*jump;bend=-2*tilt
   arm.shoulder.rotation.z=s*(1.206+.45*beat)
   arm.elbow.rotation.x=-.924
  }
  l.rotation.set(tilt,0,spread);knee.rotation.set(bend,0,0);foot.rotation.set(-tilt-bend+(k==='moonwalk'?.93*(.5+.5*s*Math.tanh(3*beat)):0),0,-spread)
 }
}
