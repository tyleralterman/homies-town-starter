const surveyMap=survey(), streetLayer=group(typeof town==="undefined"?root:town), addresses=new Map()
let sceneVisit=null, localKey, lastLayout, tickers=[]
function addPiece(parent,id,x=0,y=0,z=0){
 const item=pieces.find(a=>a.id===id)
 if(!item)return
 const p=group(parent,x,y,z)
 for(const [type,color,a,b,c,w,h,d] of item.parts)
  type==='box'?box(p,color,a,b,c,w,h,d):ball(p,color,a,b,c,w/2,h/2,d/2)
 return p
}
function cottage(p,style){
 if(style.structure?.length){
  relief(p,style.structure[0][1],4.5,5.3,3.55,true)
  houseGarden(p,style,5.45)
  return
 }
 if(style.foundation==='dog')p=dogBase(p)
 const {paint,roof,shape,garden}=style
 const w=3.25,h=shape==='tower'?4.3:2.88
 const trim=style.trimColor||'#fff1c8'
 if(style.shape==='custom'||!['cottage','tower','dome','shop'].includes(shape)||style.windows&&style.windows!=='classic'){
  fancyHouse(p,style)
  return
 }
 houseGarden(p,style,h+1.32)
 box(p,paint,0,h/2,0,w,h,3)
 if(shape==='dome')ball(p,roof,0,h,0,1.91,1.65,1.87)
 else if(shape==='shop'){
  box(p,roof,0,h,0,3.64,.35,3.33)
  for(let i=-5;i<=5;i++){
   box(p,i%2?roof:trim,i*.31,2.35,1.94,.32,.16,1.1).rotation.x=.22
   ball(p,i%2?roof:trim,i*.31,2.18,2.47,.16,.21,.1)
  }
 }else{
  for(const side of [-1,1]){
   box(p,roof,side*.83,h+.55,0,2.35,.21,3.57).rotation.z=-side*.65
   for(let j=0;j<7;j++){const n=1-(j+.5)/7;box(p,paint,side*(1-n)*1.63,h+n*.61,0,.24,n*1.22,3)}
  }
  box(p,'#914945',1,h+1,-.64,.41,1.6,.45)
 }
 for(const dir of [-1,1])for(let i=0;i<(h>4?2:1);i++){
  const x=1.04*dir,y=1.32+i*1.69
  box(p,trim,x,y,1.54,.89,1.1,.11)
  box(p,'#275260',x,y,1.61,.71,.91,.06)
  box(p,trim,x,y,1.66,.05,.9,.06);box(p,trim,x,y,1.66,.72,.05,.06)
  box(p,roof,x,y-.55,1.65,1,.12,.23)
 }
 box(p,trim,0,1,1.55,.99,2,.18);box(p,'#724341',0,.95,1.68,.81,1.9,.12)
 ball(p,'#ffd477',.27,.88,1.78,.08)
 box(p,trim,0,.08,1.95,1.24,.17,.65)
 addPiece(p,garden,-1.16,0,2.16)?.scale.setScalar(.68)
}
function dress(rig,s){

 addPiece(rig.head,s.pin)
}
function beginLives(entries){
 for(const [i,e] of entries.entries()){
  const actor=guestKey.get(e.key)
  actor.script=i<6?streetWalk(i):neighbourhoodWalk(i)
  if(!actor.h.placeholder&&!actor.h.dressed){dress(actor.h,e.features);actor.h.dressed=true}
 }
}
function frontage(u,v){
 let best,dist=Infinity
 for(const point of addresses.values()){
  const d=((point.u-u)*61.5)**2+((point.v-v)*41)**2
  if(d<dist&&d<4.6){best=point;dist=d}
 }
 return best
}
// The enamel sign by the garden path. The motif is only a picture.
const badges={
 book:'M12 7Q7 3 2 5V18Q8 16 12 20Q16 16 22 18V5Q17 3 12 7V20',
 moon:'M17 3A10 10 0 1 0 21 17A9 9 0 0 1 17 3Z',
 leaf:'M4 19Q0 5 21 3Q21 23 4 19ZM3 21L15 9M9 15V10M10 14H15',
 star:'M12 2L15 9L22 9L16.5 14L18 21L12 17L6 21L7.5 14L2 9L9 9Z',
 sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
 eye:'M2 12Q12 -2 22 12Q12 26 2 12ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
 note:'M9 17V6L20 3V15M9 10L20 7M9 17C9 12 0 16 3 20C5 22 9 20 9 17M20 15C20 10 11 14 14 18C16 20 20 18 20 15',
 spiral:'M12 12C14 9 17 13 14 15C10 19 4 13 8 8C14 1 24 10 19 17C12 27 -3 16 5 5Q8 2 13 2',
 film:'M3 4H21V20H3ZM3 8H21M3 16H21M8 4V8M16 4V8M8 16V20M16 16V20M12 8V16',
 heart:'M12 21C-8 8 8 -1 12 8C17 -1 32 8 12 21Z',
 flower:'M12 8C8 -1 16 -1 12 8C20 1 25 10 16 12C25 14 20 23 12 16C16 25 8 25 12 16C4 23 -1 14 8 12C-1 10 4 1 12 8ZM14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
 diamond:'M2 9L7 4H17L22 9L12 21ZM2 9H22M9 4L8 9L12 21L16 9L15 4',
 mask:'M3 4Q12 7 21 4Q22 19 12 22Q2 19 3 4ZM7 10L10 11M14 11L17 10M9 16Q12 18 15 16',
 wave:'M2 16Q8 19 12 13Q16 7 21 11C19 1 9 4 7 10Q5 14 2 13M3 20Q10 22 15 16Q18 13 22 15',
 flame:'M12 22C1 20 5 10 7 8L9 12Q14 6 12 2C22 10 23 20 12 22ZM12 22Q8 20 13 14Q17 19 12 22',
 brush:'M8 13L19 3Q23 1 21 6L12 16ZM12 16Q12 22 3 21Q6 19 5 16Q5 12 8 13'
}
const enamel=new Map()
function homeSign(p,s){
 if(!badges[s.emblem])return
 if(!enamel.has(s.emblem)){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d');ctx.scale(16/3,16/3)
  ctx.fillStyle='#243846';ctx.fillRect(0,0,24,24);ctx.scale(.75,.75);ctx.translate(4,4)
  ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=2.2;ctx.strokeStyle='#fff3cd';ctx.stroke(new Path2D(badges[s.emblem]))
  enamel.set(s.emblem,new T.MeshBasicMaterial({map:texture(c)}))
 }
 const sign=group(p,1.4,0,2.3)
 sign.name='sign'
 tube(sign,'#e9d9b2',0,.42,0,.045,.84,.045,8)
 const face=group(sign,0,1.06,0);face.rotation.x=-.24
 tube(face,s.roof,0,0,0,.37,.12,.37,24).rotation.x=PI/2
 geo(face,new T.CircleGeometry(.3,24),enamel.get(s.emblem),0,0,.066)
}
// One painted mesh per home instead of a hundred little ones, so real houses
// stay affordable when the whole town is in view.
const homeMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.73}),padMaterial=new T.MeshStandardMaterial({color:'#83a266',roughness:.73})
// Whatever settles on top of real geometry, matched to the painted land.
const settle={amount:{value:0},tone:{value:new T.Color('#fff')}}
for(const m of [homeMaterial,padMaterial])settling(m)
function settling(m){
 m.onBeforeCompile=s=>{
  s.uniforms.settleAmount=settle.amount;s.uniforms.settleTone=settle.tone
  s.fragmentShader='uniform float settleAmount;uniform vec3 settleTone;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float settled=settleAmount*smoothstep(.42,.72,normalize((vec4(vNormal,0.)*viewMatrix).xyz).y);diffuseColor.rgb=mix(diffuseColor.rgb,settleTone,settled);')
 }
 m.customProgramCacheKey=()=>'settle'
}
const homePool=new Map()
function fuse(home,finish=homeMaterial){
 home.updateMatrixWorld(true)
 const base=home.matrixWorld.clone().invert(),pos=[],norm=[],colour=[],idx=[],gone=[]
 const v=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3(),tint=new T.Color()
 home.traverse(o=>{
  const a=o.material,g=o.geometry
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(a)||!a.isMeshStandardMaterial||a.map||a.transparent||a.side!==T.FrontSide||a.emissive.getHex()||!g.attributes.normal)return
  m.multiplyMatrices(base,o.matrixWorld);nm.getNormalMatrix(m)
  const from=pos.length/3,P=g.attributes.position,N=g.attributes.normal,C=a.vertexColors&&g.attributes.color
  for(let i=0;i<P.count;i++){
   v.fromBufferAttribute(P,i).applyMatrix4(m);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize()
   pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z)
   tint.copy(a.color);if(C)tint.setRGB(tint.r*C.getX(i),tint.g*C.getY(i),tint.b*C.getZ(i))
   colour.push(tint.r,tint.g,tint.b)
  }
  const count=g.index?g.index.count:P.count,at=i=>from+(g.index?g.index.getX(i):i),flip=m.determinant()<0
  for(let i=0;i<count;i+=3)idx.push(at(i),at(flip?i+2:i+1),at(flip?i+1:i+2))
  gone.push(o)
 })
 if(!pos.length)return
 for(const o of gone){if(![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose();o.removeFromParent()}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
 g.setIndex(idx)
 home.add(new T.Mesh(g,finish))
}
function homeFor(style){
 const key=JSON.stringify(style),ready=homePool.get(key)?.pop()
 if(ready)return ready
 const home=new T.Group();home.userData.key=key
 cottage(home,style);homeSign(home,style);fuse(home)
 return home
}
function storeHomes(){
 for(const g of streetLayer.children){
  const home=g.userData.home
  if(!home)continue
  home.removeFromParent()
  const key=home.userData.key
  if(!homePool.has(key))homePool.set(key,[])
  homePool.get(key).push(home)
 }
}
function clearPool(){
 for(const list of homePool.values())for(const home of list)home.traverse(o=>{if(o.geometry&&![unitCube,unitBall,rockShape].includes(o.geometry))o.geometry.dispose()})
 homePool.clear()
}
function layout(items){
 storeHomes()
 streetLayer.clear();addresses.clear();tickers=[];homeGift=null
 for(const item of items){
  const lot=surveyMap.plots[item.plot]
  if(!lot)throw Error('Unknown plot '+item.plot)
  const [x,z]=xy(lot.u,lot.d),y=landY(x,z)+.055
  const g=group(streetLayer,x,y,z);g.rotation.y=lot.face;g.scale.setScalar(.75)
  tube(g,padMaterial,0,-.12,0,2.52,.36,2.46,16)
  const built=places.find(o=>o.id===item.id)
  if(built){
   g.userData.landmark=true
   const tick=built.build({root:g,group,box,ball,tube,ring,T})
   const bounds=new T.Box3().setFromObject(g,true)
   if(bounds.max.y-y>6||bounds.max.x-x>2.4||x-bounds.min.x>2.4||bounds.max.z-z>2.4||z-bounds.min.z>2.4)throw Error('Venue outside plot')
   if(tick)tickers.push({id:item.id,tick})
   }else {
   g.add(g.userData.home=homeFor(item.style))
   if(item.style.structure?.length||item.style.foundation==='dog'||!['cottage','tower','dome','shop'].includes(item.style.shape)||item.style.houseArt?.length)g.userData.studioHome=true
  }
  if(item.letter){
   const mail=group(g,-.735,.434,2.094);mail.rotation.set(-.22,.165,-.13)
   box(mail,milk,0,0,0,1.03,.69,.098,.042)
   for(const k of [-1,1])line(mail,'#b88259',[0,-.065,.055],[k*.493,.296,.055],.021)
   ball(mail,'#b62d3b',0,-.05,.08,.106,.106,.049)
  }
  if(item.gift){
   const b=group(g,.99,.03,2.03)
   box(b,'#d43c56',0,.37,0,.66,.74,.69);box(b,'#ffdc67',0,.39,0,.15,.81,.73)
   for(const s of [-1,1])ball(b,'#ffca65',s*.14,.82,0,.19,.1,.12)
   if(item.id===localKey)homeGift=b
  }
  const [u,v]=coords(V(x,y+1.43,z))
  g.userData.centre=[u,v];g.updateMatrixWorld(true);g.matrixAutoUpdate=false
  addresses.set(item.id,{visit:item.id,act:({Read:"read",Wave:"wave","Sip tea":"sip"})[item.action],u,v,z:5.7,name:item.name,x,depth:z,y,yaw:lot.face,id:2000+item.plot})
 }
 clearPool()
 sketchTown(items)
 window.dressTown?.(items)
}
window.populateTown=(profiles,spots,self)=>{
 localKey=self
 const key=JSON.stringify([profiles,spots])
 if(lastLayout===key)return
 cardKey=undefined
 lastLayout=key
 settleResidents(profiles.map(p=>({key:p.id,name:p.name,look:p.style.look,features:p.style,zones:[],events:p.local?pastimes(p.id):activityMatches(p.tags),leads:[]})))
 for(const p of profiles){const c=guestKey.get(p.id);if(c)c.photo=p.photo}
 // A profile edit can replace the rig while the greeting is still open.
 if(sceneVisit?.b){
  const a=guestKey.get(localKey),b=guestKey.get(sceneVisit.id)
  if(!a||!b)reset()
  else{
   Object.assign(sceneVisit,sceneVisit.received?{a:b,b:a}:{a,b})
   $('neighbour').firstElementChild.textContent=b.name
  }
 }
 layout([...profiles.map(p=>({...p,name:p.house||p.name+'’s house'})),...spots])
}
window.findDoor=id=>{const p=addresses.get(id);if(p){focusPlace({...p,visit:null});return true}return false}
window.exploreDoor=id=>{const p=addresses.get(id);if(p)focusPlace(p)}
function closeScene(){
 if(!sceneVisit)return
 sceneVisit.props?.removeFromParent();sceneVisit=null
 $('selfMark').hidden=$('neighbour').hidden=true
 if($('saying'))$('saying').hidden=true
 window.sceneEnded?.()
}
window.meetUp=(id,mode='meet',variant='confetti')=>{
 reset()
 const a=guestKey.get(localKey),b=guestKey.get(id)
 if(!a)return
 const point=addresses.get(id)
 const {u,d,yaw}=greenPlan,[x,z]=xy(u,d)
 if(mode==='place'&&point){
  zoom(point.u,point.v+.009,5.65)
  const m=places.find(q=>q.id===id)
  sceneVisit={a,id,mode,start:t,x:point.x+1.98*sin(point.yaw),z:point.depth+1.98*cos(point.yaw),y:point.y,yaw:point.yaw,act:point.act||m?.activity||"dance"}
 }else if(b){
  const [u0,v0]=coords(V(x,1.48,z));zoom(u0,v0,4.86)
  const props=group(town,x,.772,z);props.rotation.y=yaw
  addPiece(props,'lanterns')
  const bits=mode==='meet'||mode==='wassup'?null:surpriseProps(props,variant)
  sceneVisit={a:mode==='received'?b:a,b:mode==='received'?a:b,id,mode:mode==='received'?'prank':mode,received:mode==='received',start:real,x,z,y:.772,yaw,props,bits,variant}
  $('neighbour').firstElementChild.textContent=b.name
  mapHelp()

 }
}
window.waveTogether=()=>{
 const s=sceneVisit
 if(s?.mode==='prank'){
  s.bits?.removeFromParent?.()
  s.mode='meet';s.start=real-3;s.bits=null
 }
 if(s?.mode==='meet')s.hello=Math.max(real,s.start+1.64)
}
function playScene(time){
 const s=sceneVisit
 for(const {id,tick} of tickers)tick(reduced?0:time,s?.id===id&&!reduced?time-s.start:0)
 if(!s)return
 for(const c of actors){
  if(c===s.a||c===s.b||!c.state||c.state.host===s.id)continue
  if(Math.hypot(c.state.x-s.x,c.state.z-s.z)<5){c.state=null;c.h.obj.visible=c.h.shadow.visible=false}
 }
 const dt=reduced?4:(s.b?real:time)-s.start
 if(['meet','wassup'].includes(s.mode)&&dt<2.08){
  const [u,v]=coords(V(s.x,1.48,s.z))
  zoom(u,v,3.02+1.84*curve(dt/1.61))
 }
 s.saying=s.mode==='wassup'&&dt>1.9&&dt<6.4
 for(const [i,c] of [s.a,s.b].entries()){
  if(!c)continue
  if(s.mode==='wassup'){
   // One walks over, the other is already there and waves back.
   const f=i?1:curve(dt/1.8),dx=i?.99:-.99-4.6*(1-f)
   c.state={x:s.x+dx*cos(s.yaw),z:s.z-dx*sin(s.yaw),y:s.y,a:s.yaw+(i?-1:1)*PI/2,dist:4.6*f,
    action:!i&&f<1?'walk':i?dt>2.5&&dt<5?'wave':'idle':dt<4?'wave':'idle',loc:'Town Green',partnerId:(i?s.a:s.b).id,visiting:true}
   continue
  }
  if(s.mode==='meet'){
   const sign=i?1:-1,progress=Math.min(1,Math.max(0,(dt-.18-i*.12)/1.31))
   const f=progress<.78?progress/.89:1-(1-progress)**2/(.44*.89)
   const dx=sign*(.99+4.44*(1-f)),dz=-sign*1.52*(1-f)**2
   const greeting=dt<2.62||real>=(s.hello??Infinity)+i*.21&&real<s.hello+2.05+i*.21
   c.state={x:s.x+dx*cos(s.yaw)+dz*sin(s.yaw),z:s.z-dx*sin(s.yaw)+dz*cos(s.yaw),y:s.y+(greeting&&!reduced&&s.hello&&real>s.hello?.14*Math.max(0,sin((real-s.hello-i*.21)*7)):0),
    a:s.yaw-sign*PI/2+sign*Math.atan(.685*(1-f)),dist:4.77*f,
    action:progress<1?'walk':greeting?'wave':(Math.floor(dt/3)+i)%2?'chat':'listening',
    loc:'Town Green',partnerId:(i?s.a:s.b).id,visiting:true}
   continue
  }
  const f=curve(dt/2),dx=!s.b?(s.act==='walk'?(f-.5)*3:0):i?.96:-.96-2.8*(1-f)
  const pop=i&&s.mode==='prank'&&dt>2&&dt<2.6?.34*sin((dt-2)*PI/.6):0
  c.state={x:s.x+dx*cos(s.yaw),y:s.y+pop,z:s.z-dx*sin(s.yaw),a:s.yaw+(s.act==='walk'?PI/2:0)+(s.b?(i?-1:1)*PI/2:0),dist:f*2.8,action:(s.act==='walk'&&dt>2?'wave':s.act)||(!i&&f<1?'walk':dt<2.8?'wave':s.mode==='meet'?'chat':'idle'),loc:'Town Green',visiting:true}
 }
 if(s.bits){
  surpriseMotion(s.bits,s.variant,dt-2,reduced)
  if(dt>=2&&!s.played){s.played=true;window.impact?.()}
 }

}
window.replayLife=body=>{
 reset()
 const a=guestKey.get(localKey)
 const [x,z]=xy(greenPlan.u,greenPlan.d)
 const [u,v]=coords(V(x,1,z));zoom(u,v,5)
 sceneVisit={a,id:localKey,mode:'moment',start:t,x,z,y:.772,yaw:greenPlan.yaw,act:body.startsWith('read')?'read':body.includes('tea')?'sip':body.includes('stroll')?'walk':'dance'}
}

// Tea replays. Arrivals and new homes play at the front door, everything else
// on the Green. Shared moments bring the viewer's own avatar along.
window.replayMoment=(id,kind,shared)=>{
 reset()
 const c=guestKey.get(id),self=guestKey.get(localKey),point=addresses.get(id)
 if(!c)return false
 if((kind==='joined'||kind==='home')&&point){
  zoom(point.u,point.v+.009,5.65)
  sceneVisit={a:c,id,mode:'moment',start:t,x:point.x+1.98*sin(point.yaw),z:point.depth+1.98*cos(point.yaw),y:point.y,yaw:point.yaw,act:kind==='home'?'dance':'wave'}
  return true
 }
 const [x,z]=xy(greenPlan.u,greenPlan.d),[u,v]=coords(V(x,1,z));zoom(u,v,5)
 const act=({news:'wave',dream:'meditate',dance:'dance',music:'dance',picnic:'picnic',tea:'sip',hug:'hug',yoga:'meditate',breath:'meditate'})[kind]||'wave'
 sceneVisit={a:shared&&self?self:c,b:shared&&self?c:undefined,id,mode:'moment',start:shared&&self?real:t,x,z,y:.772,yaw:greenPlan.yaw,act}
 if(sceneVisit.b)$('neighbour').firstElementChild.textContent=c.name
 return true
}
// What people are up to this second, for Tea.
window.liveScenes=()=>{
 const out=[]
 for(const [id,c] of guestKey){
  const a=c.state
  if(!a||a.room!=null||['walk','idle','pause'].includes(a.action))continue
  const company=socialLines(c,actors)[0]?.list||[]
  out.push({id,action:a.action,loc:a.loc,with:company.filter(q=>q.privateKey&&q.state?.action===a.action).map(q=>q.privateKey)})
 }
 return out
}

// Someone who hasn't joined has no interests on the shared map, so their
// turns on the Green are chance, the same for every visitor.
function pastimes(id){
 const n=Array.from(id).reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)
 return [0,5,11].map(k=>playbill[(n+k)%playbill.length].id)
}
window.whoIsThere=k=>{
 const p=locations.get(40+Number(k))
 if(!p)return []
 return [...guestKey].filter(([,c])=>{
  const a=c.state
  if(!a||a.room!=null)return false
  const [u,v]=coords(V(a.x,a.y+1,a.z)),x=(u-.5)*61.5,y=(.5-v)*41
  return x>p.b[0]-1&&x<p.b[2]+1&&y>p.b[1]-1&&y<p.b[3]+1
 }).map(([id])=>id)
}
