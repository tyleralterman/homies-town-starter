let paused=matchMedia('(prefers-reduced-motion:reduce)').matches,t=0,real=0,last=performance.now(),selected=null,room=null,inside=null,opened=0
let view={x:.5,y:1,z:.5},target={...view},hover=null,mouse=null,snap=false,ready=false
const unitWidth=1040,unitHeight=1040/1.5,bot1=postbot(0),bot2=postbot(1),water=stream()
let reduced=paused,following=null,trackedBot=null
const compactMap=matchMedia('(max-width:840px)'),coarseMap=matchMedia('(pointer:coarse)')
const desktopHelp=$('help').textContent
function mapHelp(){
 const touch=coarseMap.matches&&navigator.maxTouchPoints>0
 const compact=touch||compactMap.matches
 const choose=touch?'Tap':'Select'
 let text=desktopHelp
 if(room)text=compact?choose+' someone inside · ← Town to return':'Select someone inside · Escape returns to town'
 else if(trackedBot)text='Following a delivery robot · Choose a place or person to stop'
 else if(selected)text='Following '+selected.name+' · Choose another person or return to town'
 else if(sceneVisit?.mode==='meet')text=touch?'Tap a name · ← Town to return':'Select a name · Esc to return'
 else if(compact)text=touch&&navigator.maxTouchPoints>1?'Drag to explore · Pinch to zoom':choose+' a person or building · Drag to explore'
 if($('help').textContent!==text)$('help').textContent=text
}
for(const media of [compactMap,coarseMap])media.addEventListener('change',mapHelp)
mapHelp()
const controls=$('controls')
function closeControls(){
 if(controls.contains(document.activeElement))controls.querySelector('summary').focus()
 controls.open=false
}
controls.addEventListener('change',closeControls)
controls.addEventListener('click',e=>{if(e.target.closest('button'))closeControls()})
document.addEventListener('pointerdown',e=>{if(controls.open&&!controls.contains(e.target))closeControls()})
window.addEventListener('blur',closeControls)
// Keep one camera transform for touch, picking, real geometry and painted terrain.
let cropWidth=1
function resize(){
 if(!canvas.clientWidth||!canvas.clientHeight)return
 cropWidth=canvas.clientWidth/(canvas.clientHeight*1.5)

 let w=Math.round(min(budget,max(435,canvas.clientWidth*min(devicePixelRatio,1.55))))
 w=Math.min(w,Math.round(budget*Math.sqrt(cropWidth)))
 renderer.setSize(w,Math.round(w/(1.5*cropWidth)),false)
}
function coords(v,cam=skyCam){let p=v.project(cam);return [(p.x+1)/2,(1-p.y)/2]}
function where(a,cam=skyCam){if(a.simple&&a.state)return coords(V(a.state.x,a.state.y+1,a.state.z),cam);return coords(a.h.anchor.getWorldPosition(new T.Vector3()),cam)}
function limit(v){
 const e=.5/v.z
 v.x=max(-1.75+e*cropWidth,min(2.75-e*cropWidth,v.x))
 v.y=max(e-.25,min(2.25-e,v.y))
}
function zoom(x,y,z){target={x,y,z:min(6.5,max(.5,z))};limit(target)}
function reverse(x,y){return [view.x+(x-.5)*cropWidth/view.z,view.y+(y-.5)/view.z]}
function highlight(a){
 let [x,y]=where(a,camera)
 let pos=coords(a.h.head.getWorldPosition(new T.Vector3()).add(V(0,.53,0)),camera)
 $('pin').style.left=(pos[0]*100)+'%';$('pin').style.top=(pos[1]*100)+'%'
 $('pin').hidden=x<0||x>1||y<0||y>1
}
function meetingMarks(){
 if(!sceneVisit?.b)return
 const {a,b}=sceneVisit
 for(const actor of [a,b]){
  const mark=$(actor.privateKey===localKey?'selfMark':'neighbour')
  const [x,y]=coords(actor.h.head.getWorldPosition(V()).add(V(0,.56,0)),camera)
  mark.hidden=x<.08||x>(actor===a?.92:.72)||y<.15||y>1
  mark.style.left=x*100+'%'
  mark.style.top=y*100+'%'
 }
 // The speech bubble rides above whoever is saying it.
 const say=$('saying')
 if(say){
  say.hidden=!sceneVisit.saying
  if(sceneVisit.saying){const [x,y]=coords(a.h.head.getWorldPosition(V()).add(V(0,.56,0)),camera);say.style.left=x*100+'%';say.style.top=y*100+'%'}
 }
}
$('selfMark').onclick=()=>window.actOnResident?.(localKey)
$('neighbour').onclick=()=>window.actOnResident?.(sceneVisit?.id)
function cardActor(){
 return room?(inside?.h.obj.visible?inside.a:null):selected
}
function openActorProfile(actor){
 if(actor?.privateKey)window.onViewProfile?.(actor.privateKey)
}
$('quickActions').onclick=()=>window.actOnResident?.(cardActor()?.privateKey)
$('viewProfile').onclick=()=>openActorProfile(cardActor())
function panelText(value){
 return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
let expandedGroup=null,activityHTML=''
function memberNames(members){
 return members.map(q=>'<button class="residentName" data-companion="'+q.id+'">'+panelText(q.name)+'</button>').join(', ')
}
function activityCard(c){
 const a=c.state,lines=socialLines(c,actors)
 const separate=lines.length&&['Cheering','At the table with','Playing with','On stage with'].includes(lines[0].label)
 const topic=['chat','listening'].includes(a.action)&&window.chatAbout?.([c.privateKey,...lines.flatMap(r=>r.list.map(q=>q.privateKey))])
 const first=!separate&&lines.length?lines.shift():null
 const location=panelText(a.loc)
 const description=first?first.label+' '+memberNames(first.list):panelText(a.caption||words[a.action])
 let html='<p>'+description+(a.action==='walk'?' ':' · at ')+location+'</p>'
 for(const {label,list} of lines){
  html+='<p class="company"><span>'+label+'</span> '+memberNames(expandedGroup===c?list:list.slice(0,3))
  if(list.length>3)html+=' <button class="morePeople" data-more aria-expanded="'+(expandedGroup===c)+'">'+(expandedGroup===c?'Less':'+'+(list.length-3))+'</button>'
  html+='</p>'
 }
 if(a.scene)html+='<div class="moment"><b>'+panelText(a.scene.label)+'</b>'+panelText(a.scene.text)+'</div>'
 if(topic)html+='<p class="company"><span>Talking about</span> '+panelText(TownUI.icon(topic)+' '+topic)+'</p>'


 return html
}
function interiorActivity(c,group){
 if(c.a){
  const p=group.find(q=>q.a&&q.a.id===c.a.state?.partnerId)
  if(p)return words[c.action]+(c.action==='listening'?' to ':' with ')+panelText(p.name)
 }else{
  const others=group.filter(q=>q!==c&&!q.a&&(c.partner&&q.partner||c.action==='dance'&&q.action==='dance'))
  if(others.length)return words[c.action]+(c.action==='listening'?' to ':' with ')+others.map(q=>panelText(q.name)).join(', ')
 }
 return words[c.action]
}
$('body').onclick=e=>{
 const link=e.target.closest('[data-companion]')
 if(link&&!room){
  const q=actors.find(x=>x.id===Number(link.dataset.companion)&&x.state)
  if(q)track(q)
  return
 }
 if(e.target.closest('[data-more]')){expandedGroup=expandedGroup===selected?null:selected;details();return}
 const b=e.target.closest('[data-resident]')
 if(b&&room)openActorProfile(guests.find(g=>g.a.id===Number(b.dataset.resident)&&g.h.obj.visible)?.a)
}
let cardKey
function syncCard(actor){
 const key=actor?.privateKey
 const box=$('card')
 // Indoors the card lists the room instead, so it is made again on the way in and out.
 const showing=key&&(room?'in ':'')+key
 if(showing!==cardKey){
  cardKey=showing
  window.onSelection?.(!!key)
  const title=$('title'),open=()=>openActorProfile(actor)
  if(key&&!room){
   title.setAttribute('role','button');title.tabIndex=0
   title.onclick=open
   title.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}
  }else{
   title.removeAttribute('role');title.removeAttribute('tabindex');title.onclick=title.onkeydown=null
  }
  box.querySelector('.mapFace')?.remove()
  $('memberActions')?.remove()
  if(key&&key!==localKey){
   const picture=actor.photo||window.residentPortrait?.(key),at=actor.faceAt
   const face=document.createElement(picture&&!at?'img':'span')
   // Closer in on the face when the photo shows the whole person, as in web/app.js.
   if(picture&&at)face.style.cssText=window.faceStyle?.(picture,at)||''
   else if(picture){face.alt='';face.src=picture}
   else face.textContent=actor.name.slice(0,1)
   face.onclick=open;face.className='mapFace';$('title').before(face)
  }
  // web/resident-card.js decides what the card says about someone.
  const about=key&&!room&&window.residentCard?.(key)||''
  if(key&&key.startsWith('local-')){
   const note=document.createElement('div')
   note.id='memberActions';note.innerHTML=about
   if(window.canWassup?.(key))TownUI.actions(note,{wassup:()=>window.cardAction?.(key,'wassup')})
   $('body').after(note)
  }else if(key&&key!==localKey){
   const panel=document.createElement('div')
   panel.id='memberActions'
   panel.innerHTML=about
   const actions={}
   for(const k of ['wassup','gift','prank'])actions[k]=()=>window.cardAction?.(key,k)
   TownUI.actions(panel,actions)
   $('body').after(panel)
  }
 }
 box.classList.toggle('person',!!key&&!room)
}
function details(){
 let panel=$('card'),text='',label='',hide=true
 $('pin').hidden=true
 panel.className=room?'list':''
 if(room){
  hide=false;label=room.name
  for(let i=room.floors.length-1;i>=0;i--){
   let group=[...insiders.filter(c=>c.i===i),...(i?[]:guests.filter(x=>x.h.obj.visible))]
   text+='<small>Floor '+(i+1)+' · '+(group[0]?.loc||roomName(room,i))+'</small>'
   for(let c of group){
    const name=c.name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const link=c.a?.privateKey&&window.onViewProfile
    const who=link?'<button class="residentName" data-resident="'+c.a.id+'">'+name+'</button>':'<strong class="'+(inside===c?'chosen':'')+'">'+name+'</strong>'
    text+='<p>'+who+' · '+interiorActivity(c,group)+'</p>'
   }
  }
  if(inside?.h.obj.visible)highlight(inside)
 }else if(selected){
  hide=false;label=selected.name;let a=selected.state
  text=activityCard(selected)
  if(a.room==null)highlight(selected)
 }
 if($('title').textContent!==label)$('title').textContent=label
 if(activityHTML!==text){$('body').innerHTML=text;activityHTML=text}
 const actor=cardActor(),button=$('viewProfile')
 syncCard(hide?null:actor)
 button.hidden=!(actor?.privateKey&&window.onViewProfile&&(window.namedTown||!actor.privateKey.startsWith('local-')))
 $('quickActions').hidden=button.hidden||!window.actOnResident||actor.privateKey!==localKey
 if(!button.hidden){
  const caption=actor.privateKey.startsWith('local-')?'About '+actor.name:room?'View profile · '+actor.name:'View profile'
  if(button.firstChild.nodeValue!==caption+' ')button.firstChild.nodeValue=caption+' '
 }
 panel.hidden=hide
 $('back').hidden=showLabels||!room&&!selected&&!trackedBot&&!picked&&target.z===.5&&target.x===.5&&target.y===1
}
function enter(s,follow=null){
 leavePlace();labels(false)
 selected=null;room=s;inside=null;opened=real;following=follow
 buildSlice(s)
 inside=follow?guests.find(g=>g.a===follow):null
 const link=locations.get(s.id+1);zoom(link.u,link.v,3.56)
 mapHelp()
 $('hint').hidden=true
}
function reset(){
 closeScene();
 leavePlace();labels(false)
 selected=null;room=null;inside=null;following=null;trackedBot=null;zoom(.5,cropWidth<.8?.71:1,cropWidth<.8?.81:.5)
 mapHelp()
 $('hint').hidden=true
}
function track(c){
 reset();expandedGroup=null;selected=c
 mapHelp()
}
function closest(x,y){
 let list=room?[...insiders,...guests]:actors
 let best=null,nearest=Infinity
 for(let c of list){
  if(!c.h.obj.visible)continue
  let [u,v]=where(c,camera)
  let dx=(u-x)*canvas.clientWidth,dy=(v-y)*canvas.clientHeight
  let size=canvas.clientWidth*(room?1/(camera.right-camera.left):view.z/(61.5*cropWidth)),r=Math.max(view.z<.7?3:6,size*.482),q=Math.max(view.z<.7?5:9,size*1.02)
  let dist=(dx/r)**2+(dy/q)**2
  if(dist<1.15&&dist<nearest){nearest=dist;best=c}
 }
 return best
}
const giftRay=new T.Raycaster()
let homeGift=null
function hit(x,y){
 if(homeGift&&!room&&window.onHomeGift){
  giftRay.setFromCamera({x:x*2-1,y:1-y*2},camera)
  if(giftRay.intersectObject(homeGift,true).length)return {gift:true}
 }
 let c=closest(x,y)
 if(c)return {c}
 if(!room)for(const bot of [bot1,bot2]){
  const [u,v]=coords(bot.position.clone().add(V(0,.7,0)),camera),reach=max(.012,.9*view.z/61.5)
  if(abs(u-x)*cropWidth<reach&&abs(v-y)/1.5<reach)return {bot}
 }
 if(room)return {}
 return {s:address(...reverse(x,y))}
}
function click(x,y){
 const {c,s,gift,bot}=hit(x,y)
 if(gift)return window.onHomeGift()
 if(bot){reset();trackedBot=bot;mapHelp();return}
 if(room){following=null;inside=c||null;return}
 if(sceneVisit?.b&&(c===sceneVisit.a||c===sceneVisit.b))return window.actOnResident?.(c.privateKey)
 if(c){track(c);return}
 if(s){if(s.shop&&picked?.id===s.id)enter(s.shop);else focusPlace(s);return}
 let [u,v]=reverse(x,y)
 if(u<-.5||u>1.5||v<0||v>2)return
 leavePlace();labels(false);selected=trackedBot=null;mapHelp()
 zoom(u,v,target.z>1.2?1:target.z<.7?1:2.56)
}
function pointer(e){let r=canvas.getBoundingClientRect();return [(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]}
let press=new Map(),pinch=0
canvas.onpointerdown=e=>{
 let [x,y]=pointer(e);canvas.setPointerCapture(e.pointerId);press.set(e.pointerId,[x,y])
 mouse={x,y,tx:target.x,ty:target.y,moved:press.size>1}
 if(press.size===2){let [a,b]=[...press.values()];pinch=Math.hypot((a[0]-b[0])*1.5*cropWidth,a[1]-b[1])}
}
canvas.onpointermove=e=>{
 if(!ready)return
 let [x,y]=pointer(e)
 if(mouse&&press.has(e.pointerId)){
  press.set(e.pointerId,[x,y])
  if(room)return
  if(press.size===2){
   let [a,b]=[...press.values()],dist=Math.hypot((a[0]-b[0])*1.5*cropWidth,a[1]-b[1])
   if(pinch>.01){selected=trackedBot=null;mapHelp();leavePlace();labels(false);let z=target.z*dist/pinch,cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2
    zoom(target.x+(cx-.5)*cropWidth*(1/target.z-1/z),target.y+(cy-.5)*(1/target.z-1/z),z)}
   pinch=dist;mouse.moved=true;return
  }
  if(Math.hypot(x-mouse.x,y-mouse.y)>.006)mouse.moved=true
  if(mouse.moved){selected=trackedBot=null;mapHelp();leavePlace();labels(false);zoom(mouse.tx+(mouse.x-x)*cropWidth/target.z,mouse.ty+(mouse.y-y)/target.z,target.z)}
 }else if(e.pointerType==='mouse'){
  let {c,s,gift,bot}=hit(x,y)
  canvas.style.cursor=c||s||gift||bot?'pointer':room?'default':view.z>1.05?'grab':'zoom-in'
  let name=gift?'Unwrap present':bot?'Delivery robot':c?.name||s?.name
  $('hint').textContent=name||'';$('hint').hidden=!name||!!room
 }
}
canvas.onpointerleave=()=>$('hint').hidden=true
canvas.onpointerup=e=>{press.delete(e.pointerId);if(ready&&mouse&&!mouse.moved)click(...pointer(e));mouse=null;$('hint').hidden=true}
canvas.onpointercancel=e=>{press.delete(e.pointerId);mouse=null}
canvas.onwheel=e=>{
 if(room)return
 e.preventDefault();selected=trackedBot=null;mapHelp();leavePlace();labels(false);let [x,y]=pointer(e),z=min(6.5,max(.5,target.z*Math.exp(-e.deltaY*.0025)))
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&!e.ctrlKey){zoom(target.x+cropWidth*e.deltaX/(canvas.clientWidth*target.z),target.y,target.z);return}
 zoom(target.x+(x-.5)*cropWidth*(1/target.z-1/z),target.y+(y-.5)*(1/target.z-1/z),z)
}
function toggle(){paused=!paused;$('pause').textContent=paused?'Play':'Pause'}
$('pause').onclick=toggle;$('pause').textContent=paused?'Play':'Pause'
$('back').onclick=$('close').onclick=reset
$('time').onchange=lighting

$('find').onchange=e=>{if(e.target.value!==''){track(actors[+e.target.value]);e.target.value=''}}
$('places').onchange=e=>{if(e.target.value!==''){enter(shops[+e.target.value]);e.target.value=''}}
window.onkeydown=e=>{if(e.key==='Escape')return controls.open?closeControls():reset();if(e.target.tagName!=='SELECT'&&!room&&['ArrowLeft','ArrowRight'].includes(e.key)){let x=target.x+(e.key==='ArrowLeft'?-.64:.64)/target.z;let y=target.y,z=max(.75,target.z);reset();zoom(x,y,z);e.preventDefault()}if(e.target===canvas&&e.code==='Space'){toggle();e.preventDefault()}}
onresize=resize
new ResizeObserver(resize).observe(canvas)
function setCamera(){
 camera.copy(skyCam)
 let left=view.x-.5*cropWidth/view.z,top=view.y-.5/view.z
 uniforms.crop.value.set(left,top,view.z,cropWidth)
 camera.setViewOffset(1500,1000,left*1500,top*1000,1500*cropWidth/view.z,1000/view.z)
 camera.updateMatrixWorld()
}
function slice(){
 let n=room.floors.length,age=real-opened,f=reduced?1:curve((age-.204)/.73)
 let wide=canvas.clientWidth>820
 uniforms.detail.value=reduced?1:curve(age/.476)
 let span=max(wide?16.69:13.86,(3.58*n+(room.id===5?3.89:2.89))*1.5)
 let size=span*(reduced?1:1+.26*(1-curve(age/.47)))
 camera.clearViewOffset()
 Object.assign(camera,{left:-size/2,right:size/2,top:size/(3*cropWidth),bottom:-size/(3*cropWidth)})
 let shift=wide?-size*.119:0
 camera.position.set(shift+8,n*1.812+7.04,25)
 camera.lookAt(shift,n*1.812,0)
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 updateRooms(t,f,room)
}
function draw(now){
 if(window.nightRest||document.hidden){last=now;requestAnimationFrame(draw);return}
 let dt=max(0,min(.35,(now-last)/1000));last=now
 tune(dt);real+=dt
 if(!paused)t+=dt
 shows.prepare(t);animateTown(t)
 if((selected&&!selected.state)||(following&&!following.state))reset()
 if(following&&following.state.room!==room?.id)track(following)
 if(selected){
  if(selected.state.room!=null)enter(shops[selected.state.room],selected)
  else {let [x,y]=where(selected);zoom(x,y,3.266)}
 }else if(trackedBot){
  const [x,y]=coords(trackedBot.position.clone())
  if(x<.02||x>.98)reset();else zoom(x,y,3.6)
 }
 let speed=reduced?1:1-Math.exp(-dt*8.45)
 for(let k of ['x','y','z'])view[k]=mix(view[k],target[k],speed)
 limit(view)

 setCamera();uniforms.clock.value=t;uniforms.detail.value=0
 town.visible=!room;doll.visible=!!room
 if(room)slice()
 else{
  water(t);rail(t,darkness)
  for(let [i,bot] of [bot1,bot2].entries()){
   let x=-34+68*((t/(i?47:36)+.35)%1)
   bot.position.set(i?-x:x,.213+.024*sin(7*t),i?5.16:3.31)
   bot.rotation.y=i?-1.22:1.22
   bot.scale.setScalar(.763)
  }
 }
 sun.intensity=room?1.52:2.76-darkness*1.61
 hem.intensity=room?1.01:1.995-.99*darkness
 rim.intensity=room?1.06:1.81
 ornaments.step(t);shows.step(t);stepSkin(real);signs();renderer.render(root,camera);window.metrics={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:canvas.width}
 details();meetingMarks()
 if(!ready){window.gameReady=true;$('status').hidden=true;ready=true}
 requestAnimationFrame(draw)
}
async function start(){
 resize();populate();initializeMap();setupResidents();initializeSkins()
 if(cropWidth<.8){zoom(.5,.71,.81);view={...target}}
 for(let a of actors.slice().sort((a,b)=>a.name.localeCompare(b.name)))$('find').add(new Option(a.name,a.id))
 for(let b of shops)$('places').add(new Option(b.name,b.id))
 showParty();visitors();window.castReady=true;window.onCastReady?.();await Promise.all([lighting(),loadIds()])
 setInterval(()=>{if(+$('time').value<0)lighting()},30000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)lighting()})
 last=performance.now();requestAnimationFrame(draw)
}
start().catch(e=>{$('status').textContent=e.message;console.error(e)})


