// The visual rides the existing actor's route, wrists and prop sockets.
// Cross-sections run from the bottom to the top of a sculpted form.
function plumeForm(parent,colour,rows,n=18){
 const positions=[],triangles=[]
 for(let j=0;j<rows.length;j++){
  const [y,w,d,x=0,z=0,rise=0]=rows[j]
  for(let i=0;i<n;i++){
   const a=tau*i/n
   positions.push(x+w*sin(a),y+rise*cos(a),z+d*cos(a))
   const p=n*j+i,q=n*j+(i+1)%n
   if(j)triangles.push(p-n,q-n,p,q-n,q,p)
   if(i>0&&i<n-1&&(j===0||j===rows.length-1))triangles.push(n*j,...(j?[p,q]:[q,p]))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(triangles);g.computeVertexNormals()
 return geo(parent,g,colour,0,0,0)
}
function plumePanel(p,col,points){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
 const indices=[]
 for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1)
 g.setIndex(indices);g.computeVertexNormals()
 const m=mat(col).clone();m.side=T.DoubleSide
 return geo(p,g,m,0,0,0)
}
// A twisted willow circlet with folded leaves and a bone crescent.
// A twisted willow circlet with folded leaves and a bone crescent.
function wildCrown(mask){
 const crown=group(mask);crown.name='Laurel'
 const bough=(u,lift=0)=>[(.29+.012*sin(3*u))*sin(u),.15+.002*cos(u)+.012*sin(3*u+.44)+lift,(.223+.025*cos(u))*cos(u)-.008]
 for(const s of [-1,1]){
  path(crown,s<0?'#60321d':'#995328',Array.from({length:49},(_,j)=>{
   const u=tau*j/48
   return bough(u,s*.014*sin(8*u))
  }),.016)
 }
 const foliage=['#144638','#387138','#7d9f39','#8caf78','#195443','#528446']
 function leaf(p,x,y,z,angle,len,w,k){
  const stem=group(p,x,y,z)
  stem.rotation.z=angle;stem.rotation.x=.22*cos(k*3)
  const a=[0,0,0],mid=[0,.47*len,.4*w],tip=[.09*len*sin(k),len,.008]
  for(const side of [-1,1]){
   const edge=[side*w,.41*len,0]
   plumePanel(stem,foliage[(k+(side===1?1:0))%6],[a,edge,tip,mid])
  }
 }
 for(let i=0;i<26;i++){
  const u=(i+.5)*tau/26
  const g=group(crown,...bough(u));g.rotation.y=u
  const s=u<PI?1:-1
  leaf(g,0,-.011,.011,-s*(.84+.25*sin(i*3)),.116+.027*cos(i*4),.034,i%5)
  if(i%3!==1)leaf(g,0,.01,.008,-s*(1.85+.15*sin(i)),.095,.029,(i+4)%6)
 }
 for(const side of [-1,1]){
  const g=group(crown,side*.242,.163,.091)
  g.scale.x=side
  const branch=[[0,0,0],[.079,.044,.001],[.113,.119,-.03],[.189,.159,-.064],[.224,.222,-.103]]
  if(side<0)g.scale.multiplyScalar(.85)
  for(let i=0;i<4;i++)line(g,i<2?'#60372a':'#87421d',branch[i],branch[i+1],.021-.004*i,.017-.004*i)
  line(g,'#633220',branch[2],[.122,.208,-.016],.012,.003)
  line(g,'#77412a',branch[3],[.242,.164,-.067],.009,.002)
  leaf(g,.072,.037,0,-1.31,.14,.043,1)
  leaf(g,.046,.021,.047,-.5,.137,.042,4)
  leaf(g,.03,.001,.063,-1.98,.117,.035,0)
  if(side===1)leaf(g,.148,.131,-.05,-.31,.095,.025,2)
  for(const [x,y,z] of [[.04,.044,.066],[.077,.017,.05],[.023,-.001,.077]]){
   ball(g,'#bb1935',x,y,z,.026)
   ball(g,'#ff9b53',x-.005,y+.012,z+.02,.007)
  }
 }
 const charm=group(crown,0,.178,.265)
 const horn=u=>[.064*sin(u),.064*(1-cos(u))-.053,0]
 for(let i=-7;i<7;i++)line(charm,'#ffdfa1',horn(i*.29),horn((i+1)*.29),.015*(1-(i/7)**2)+.001,.015*(1-((i+1)/7)**2)+.001,8)
 ball(charm,'#ffb344',0,.007,0,.016)
 // All the foraged details move together. Bake the twig, leaf and berry
 // colours into a single draw without flattening the animated ears or eyes.
 crown.updateWorldMatrix(true,true)
 const local=crown.matrixWorld.clone().invert(),pos=[],nor=[],col=[],idx=[]
 crown.traverse(o=>{
  if(!o.isMesh)return
  const m=local.clone().multiply(o.matrixWorld)
  const n=new T.Matrix3().getNormalMatrix(m),v=V()
  const {position,normal}=o.geometry.attributes,offset=pos.length/3
  for(let i=0;i<position.count;i++){
   pos.push(...v.fromBufferAttribute(position,i).applyMatrix4(m).toArray())
   nor.push(...v.fromBufferAttribute(normal,i).applyNormalMatrix(n).toArray())
   col.push(...o.material.color.toArray())
  }
  const ix=o.geometry.index
  const flipped=m.determinant()<0
  for(let i=0;i<(ix?ix.count:position.count);i+=3){
   const at=j=>offset+(ix?ix.getX(i+j):i+j)
   if(flipped)idx.push(at(0),at(2),at(1))
   else idx.push(at(0),at(1),at(2))
  }
 })
 crown.clear()
 const g=new T.BufferGeometry()
 for(const [name,a] of Object.entries({position:pos,normal:nor,color:col}))g.setAttribute(name,new T.Float32BufferAttribute(a,3))
 g.setIndex(idx)
 geo(crown,g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84}),0,0,0)

}
function laurelFox(head){
 const orange='#ed590e',honey='#ff8623',cream='#fff0cf',black='#211322',copper='#a23010',eyes=[],ears=[]
 const mask=group(head,0,-.005,.007)
 mask.name='Fox'
 plumeForm(mask,orange,[[-.246,.065,.109,0,.052],[-.184,.168,.195,0,.049],[-.079,.283,.25,0,.029],[.01,.309,.27],[.114,.258,.247],[.198,.212,.189],[.254,.087,.095],[.261,.003,.004]],24)
 // Cross sections normal to the length of the muzzle give a continuous taper.
 const muzzle=group(mask);muzzle.scale.z=.91
 const jaw=group(muzzle);jaw.rotation.x=PI/2
 plumeForm(jaw,cream,[[.087,.177,.106,0,.143],[.23,.157,.083,0,.162],[.334,.119,.059,0,.181],[.458,.065,.039,0,.17],[.495,.018,.015,0,.163]])
 plumeForm(jaw,honey,[[.18,.129,.114,0,.058],[.275,.104,.082,0,.067],[.423,.068,.046,0,.114],[.485,.043,.023,0,.14]])
 plumeForm(muzzle,black,[[-.172,.012,.012,0,.502],[-.136,.054,.04,0,.49],[-.109,.045,.031,0,.483],[-.105,.026,.018,0,.478]],12)
 ball(muzzle,'#955c4c',-.013,-.115,.506,.013,.005,.009)
 for(const s of [-1,1]){
  const ear=group(mask,.174*s,.105,-.075);ears.push(ear)
  ear.rotation.z=-s*(s>0?.42:.29)
  plumeForm(ear,orange,[[0,.13,.098],[.114,.126,.077],[.28,.055,.041],[.383,.002,.003]],12)
  plumeForm(ear,black,[[.256,.073,.051],[.354,.031,.021],[.422,.001,.001]],12)
  plumePanel(ear,'#612331',[[-.098,.1,.096],[.098,.1,.096],[0,.356,.03]])
  plumePanel(ear,'#e9835a',[[-.069,.098,.101],[.065,.098,.101],[0,.273,.071]])
  const cheek=group(mask);cheek.scale.x=s
  // Sculpt each cheek as a swept wedge, narrowing towards the jaw.
  const root=[.063,-.16,.28],temple=[.213,-.051,.223],ridge=[.235,-.113,.202],low=[.107,-.218,.198]
  const cheekTip=[.395,.004,.016],lowerTip=[.323,-.11,.027]
  plumePanel(cheek,cream,[root,temple,ridge,low])
  plumePanel(cheek,cream,[ridge,temple,cheekTip,[.314,-.081,.121]])
  plumePanel(cheek,'#f2d2a1',[ridge,[.314,-.081,.121],lowerTip,[.16,-.2,.115],low])
  plumePanel(cheek,'#ffeac1',[low,[.16,-.2,.115],lowerTip,[.13,-.169,-.093]])
  plumePanel(cheek,orange,[[.21,.027,.196],[.392,.079,.018],[.275,-.037,.098]])
  const eye=group(mask,s*.145,.004,.241);eyes.push(eye)
  eye.rotation.y=s*.526
  const side=group(eye);side.scale.x=s
  // Soft, smiling almond eyes with an off-centre catchlight.
  const iris=group(side,0,-.006,.007)
  iris.scale.set(1.09,s===1?.83:.70,.92)
  iris.rotation.z=.032
  ball(iris,'#48221e',0,.003,.002,.052,.038,.017)
  ball(iris,'#dc781b',0,-.003,.01,.044,.033,.014)
  ball(iris,'#301921',-.006+s*.006,.002,.014,.03,.031,.016)
  ball(iris,'#fff6cf',-.005-s*.006,.015,.028,.010,.01,.005)
  ball(iris,'#ffdf98',.011,-.008,.027,.004)
  path(iris,'#67301b',[[-.052,-.003,.002],[-.028,.029,.011],[.007,.035,.018],[.04,.024,.009],[.057,.014,.002]],.004)
  // Trace the brow over the curved temple, including the raised side.
  const lift=s===1?.024:-.011
  const brow=(x,y)=>{
   const f=(y-.01)/.104,w=.309-.051*f,d=.27-.023*f
   return [x,y,d*Math.sqrt(1-(x/w)**2)+.004]
  }
  const arch=[brow(.088,.066+lift*.74),brow(.127,.081+lift),brow(.166,.075+lift*.83),brow(.205,.049+lift*.42)]
  const lo=[arch[0],brow(.125,.064+lift),brow(.163,.06+lift*.83),arch[3]]
  for(let j=0;j<3;j++)plumePanel(cheek,'#ffbb52',[arch[j],arch[j+1],lo[j+1],lo[j]])
  // A restrained, asymmetric smile follows the edge of the muzzle.
  path(cheek,'#572120',[[0,-.174,.452],[.035,-.183,.434],[.068,-.192,.414],[.092,-.196,.375],[.121,-.189,.31],[.142,-.175,.266],[.159,s===1?-.136:-.17,.238]],.005)
 }
 wildCrown(mask)
 return {mask,eyes,ears}
}

function sealTrain(upper){
 const root=group(upper,0,-.026,0),swim=group(root),fin=group(swim,0,-.633,-.32)
 root.name='Seal'
 const slate='#425579',pearl='#a0c5ce',dark='#263956'
 plumeForm(swim,slate,[[-.688,.085,.081,0,-.375],[-.59,.144,.122,0,-.278],[-.491,.181,.166,0,-.154],[-.351,.216,.202,0,-.056],[-.205,.239,.203],[0,.208,.15],[.086,.153,.12]])
 plumeForm(swim,pearl,[[-.579,.014,.022,0,-.154],[-.454,.086,.053,0,.015],[-.328,.126,.069,0,.104],[-.206,.154,.088,0,.137],[-.05,.101,.052,0,.09]])
 const flippers=[]
 for(const s of [-1,1]){
  const foot=group(fin,.037*s,0,-.013);flippers.push(foot)
  foot.rotation.z=s*.73
  plumeForm(foot,dark,[[-.348,.015,.018,0,-.148],[-.299,.104,.036,0,-.122],[-.216,.123,.064,0,-.103],[-.094,.092,.072,0,-.055],[0,.053,.06]],12)
  for(let i=-1;i<=1;i++)path(foot,'#6686a2',[[0,-.093,.01],[.04*i,-.195,-.041],[.068*i,-.29,-.092]],.008)
  for(let i=0;i<4;i++)ball(swim,dark,s*[.196,.22,.178,.139][i],-.13-i*.108,[-.087,.022,-.156,-.257][i],.021,.03,.034)
 }
 return {root,fin,flippers}
}
function nectarWings(upper){
 const wings=[]
 for(const side of [-1,1]){
  const hinge=group(upper,side*.18,.493,-.154)
  hinge.scale.x=side
  const fan=group(hinge);fan.name='Hummingbird'
  const paints=['#c0fff3','#59e0d6','#10abbc','#318aca','#3b59aa','#503796']
  const streaks=[]
  for(let i=0;i<6;i++){
   const feather=group(fan)
   feather.rotation.z=.12-.099*i;feather.position.z=.006*i
   const length=.94-.067*i
   const featherBody=ball(feather,paints[i],.5*length,0,0,.506*length,.087,.027)
   featherBody.rotation.y=-.124
   const g=featherBody.geometry.clone(),a=g.attributes.position
   for(let j=0;j<a.count;j++)a.setY(j,a.getY(j)*(1-.61*a.getX(j)))
   g.computeVertexNormals();featherBody.geometry=g
  }
  // A translucent sweep, brightest at the leading edge and fading into
  // the stroke, keeps fast beats readable even at a low frame rate.
  for(let j=1;j<=3;j++){
   const m=new T.MeshBasicMaterial({color:'#8efbf9',opacity:.18/j,transparent:true,depthWrite:false,side:T.DoubleSide})
   const blur=group(hinge)
   const plume=ball(blur,m,.446,-.036,.052,.469,.148,.025)
   plume.rotation.y=-.124;streaks.push(blur)
  }
  wings.push({hinge,fan,streaks,side})
 }
 return wings
}
function flightRig(parent,a){
 const obj=group(parent),upper=group(obj,0,.89,0),head=group(upper,0,.919,.033)
 const arms=[],legs=[],pine='#075c42',jade='#138855',trim='#f4af24',ivory='#fff4d6',dark='#351f22'
 obj.name='Laurel flyer'
 plumeForm(upper,pine,[[-.078,.257,.186,0,-.014,.046],[.113,.217,.167],[.276,.199,.147],[.508,.279,.18],[.593,.253,.164],[.668,.126,.12]])
 tube(upper,ivory,0,.667,0,.128,.115,.106)
 plumePanel(upper,ivory,[[-.147,.628,.132],[0,.284,.172],[.147,.628,.132]])
 for(const k of [-1,1]){
  const leg=group(obj,k*.109,.898,0),knee=group(leg,0,-.399),foot=group(knee,0,-.409)
  leg.parts={knee,foot};leg.visible=false;legs.push(leg)
  const shoulder=group(upper,.241*k,.548,0),elbow=group(shoulder,0,-.316,0),wrist=group(elbow,0,-.319,0)
  arms.push({shoulder,elbow,wrist,k})
  ball(shoulder,jade,0,0,0,.096)
  tube(shoulder,jade,0,-.161,0,.075,.32,.096)
  ball(elbow,jade,0,0,0,.076)
  tube(elbow,pine,0,-.112,0,.067,.233,.08)
  tube(elbow,trim,0,-.214,0,.069,.022)
  tube(elbow,'#fc6512',0,-.273,0,.066,.101,.063)
  const paw=group(wrist);paw.name='Fox paw'
  ball(paw,dark,0,-.027,0,.078,.083,.078)
  for(let j=-1;j<=1;j++)ball(paw,'#502a20',j*.044,-.078,.023,.035,.047,.046)
  plumePanel(upper,jade,[[.037*k,.22,.186],[.214*k,.502,.152],[.152*k,.537,.162],[.22*k,.59,.132],[.097*k,.667,.124]])
  path(upper,trim,[[.098*k,.657,.132],[.052*k,.446,.189],[.006*k,.239,.185]],.008)
  ball(upper,'#9d1b38',k*.058,.562,.198,.068,.044,.03).rotation.z=k*.16
  box(upper,jade,k*.151,.081,.133,.115,.032,.028,.007).rotation.z=-k*.16
 }
 for(let j=0;j<3;j++)ball(upper,trim,0,.185-.082*j,.178,.017)
 ball(upper,trim,0,.562,.224,.031)
 const flight={...laurelFox(head),...sealTrain(upper),wings:nectarWings(upper),rest:0,drive:0,quiet:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
 return {obj,upper,head,arms,legs,a,flight}
}
function restFlukes(f,n){
 f.root.rotation.x=.27+1.0*n
 f.root.scale.y=1-.65*n
 f.root.rotation.y=-.73*n
}
function travelFormPose(h,time,mode,y,gait){
 const {obj,upper,arms,head,shadow,flight:f}=h,go=mode==='walk'&&!h.indoor
 if(!f){ridePose(h,time,go,y,gait);return}
 const dt=f.last==null?.1:clamp(time-f.last)
 f.last=time
 const t=f.quiet?0:time
 const rest=mode==='picnic'?1:mode==='sit'?.61:0
 f.drive=mix(f.drive,go?.58+.14*gait:0,1-Math.exp(-dt*9))
 const drive=f.drive,swish=sin(t*3.8),lift=sin(4.9*t)+.34*sin(9.8*t-.64)
 const flying=go||mode==='idle'||mode==='wave'||mode==='chat'||mode==='listen'
 if(flying)obj.position.y=y+obj.scale.y*(.147+.144*drive+.052*lift+.022*swish)
 if(!rest)shadow.scale.x=.81-.13*drive-.042*lift
 if(go){
  upper.rotation.set(.08+drive*.39,.042*swish,.108*sin(t*3.1))
  head.rotation.set(-.31*drive+.042*sin(t*4.9-.51),.154*sin(t*1.63),-.06*sin(t*3))
  for(const arm of arms){
   arm.shoulder.rotation.set(.15+.58*drive+.06*swish,0,arm.k*(.25+.15*drive))
   arm.elbow.rotation.set(-.56-.14*swish,0,0)
  }
 }
 restFlukes(f,rest)
 f.root.rotation.x+=rest?0:.044+.126*drive+.07*sin(4.9*t-.88)
 f.root.rotation.z=.2+.23*sin(3.1*t-.54)
 f.fin.rotation.x=.02+.34*sin(4.9*t-1.51)
 f.fin.rotation.y=.3*sin(t*3.1-1.1)
 // Keep the line of the eyes visible to the high town camera.
 f.mask.rotation.x=go?-.21:mode==='idle'||mode==='chat'||mode==='wave'?-.11:0
 f.mask.rotation.z=-.042+.032*sin(2.4*t)
 f.mask.rotation.y=.08*sin(1.65*t+.43)
 const blink=1-.96*Math.pow(max(0,cos(t*1.67+1.24)),320)
 const flutter=2*PI*9.65*t+.74*sin(t*4)
 for(let i=0;i<2;i++){
  f.eyes[i].scale.y=blink
  f.ears[i].rotation.x=.13*drive+.066*sin(5*t+i)+.25*Math.pow(max(0,sin(2*t+i)),32)
  const {hinge,fan,streaks,side}=f.wings[i]
  // Time-based sweep plus phase-delayed translucent exposures.
  const stroke=phase=>.52+.11*drive+(.42+.074*drive)*sin(phase)
  hinge.rotation.y=side*(.43+.34*drive)
  hinge.rotation.x=.15+.28*cos(flutter)
  fan.rotation.z=stroke(flutter)
  for(let j=0;j<streaks.length;j++){
   streaks[j].visible=!f.quiet
   streaks[j].rotation.z=stroke(flutter-(j+1)*.335)
  }
  f.flippers[i].rotation.z=side*(.73+.12*swish)
 }
}
