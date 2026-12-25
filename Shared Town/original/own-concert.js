// A concert that has the Green to itself for as long as concert.mjs says: a headliner
// on bass, a band of neighbours who take turns, and a crowd that comes and goes.
// Everything is worked out from the clock and the song's own beat, so every screen
// shows the same moment, in time with the music for anyone who taps Listen.
// import.cjs pastes this in after the Green's ordinary shows, which it wraps. Nothing
// inside them changes, and they pick up where they left off when it ends.
// It borrows residents through greenSlot, from 200 up, and never invents anyone.
const townConcert=(()=>{
 const BASE=200,SHIFT=1440,STAY=960,SPOTS=26,
  // A phone draws fewer of the crowd: the same people in the same places, minus the edges.
  ROOM=innerWidth<=760||navigator.hardwareConcurrency<=4?17:SPOTS,plain={...shows}
 let data=null,skew=0,running=false,stage=null,ground=null,base=null,score=null,asked=0,seen=0,checked=-9,said=-9
 let band=[],waiting=[],crowd=[],set=null,behind=[],wasGreen=null
 const still=()=>paused||reduced
 const clock=()=>(Date.now()+skew-data.start)/1000
 // Someone who asked for less motion gets a still picture that changes every half minute.
 const time=()=>{const s=clock();return still()?Math.floor(s/30)*30+.2:s}
 const chance=s=>storyRoll('concert '+s)
 const on=()=>running&&!meeting
 window.setConcert=c=>{
  if(!c||!Number.isFinite(c.start)||!Array.isArray(c.band)){data=null;return}
  const drift=c.now-Date.now();if(!data||Math.abs(drift-skew)>1500)skew=drift
  data=c;if(running)checked=-9
  if(!score&&!asked){asked=1;fetch('/concert/score').then(r=>r.ok?r.json():null).then(v=>{if(v?.beats?.length>2)score=v;else asked=0}).catch(()=>{asked=0})}
 }

 // ---- The song ----
 // How many beats in, as a number that glides from one to the next.
 function beats(v){
  const list=score?.beats;if(!list)return v*2.8
  const n=list.length;let i=0,j=n-1;if(v>=list[j])return (n-1)*8+(v-list[j])*2.79;if(v<list[0])return (v-list[0])*2.74
  while(j-i>1){const m=i+j>>1;list[m]<=v?i=m:j=m}
  return (i+(v-list[i])/(list[i+1]-list[i]))*8
 }
 const within=(k,v,ease=.8)=>(score?.[k]||[]).reduce((m,[a,b])=>max(m,curve((v-a)/ease)*curve((b-v)/ease)),0)
 function moment(){
  const s=time(),v=s%data.cycle,b=beats(v),end=score?.length||229
  return {s,v,b,p:sin(b*PI/2),bounce:abs(sin(b*PI/2)),hit:1-(b%1+1)%1,chorus:within('chorus',v),soft:within('soft',v,1.6),solo:within('solo',v),spoken:within('spoken',v,.5),bows:v>end-.5}
 }
 let now_=null

 // ---- Who is where ----
 // x is left to right, y up, z toward the crowd, in the Green's own space.
 const world=(x,y,z,a=0)=>{const {yaw}=greenPlan;return {x:ground.x+x*cos(yaw)+z*sin(yaw),y:ground.y+y,z:ground.z-x*sin(yaw)+z*cos(yaw),a:yaw+a}}
 const deck=greenPlan.deckH+.034,lawn=.174,front=-12.55
 const parts={
  lead:{at:[0,deck+.24,front,0],caption:'Singing and playing bass',action:'sing'},
  drums:{at:[0,deck+.52,-15.02,0],caption:'Playing the drums',action:'drums'},
  guitar:{at:[2.05,deck,-13,-.12],caption:'Playing guitar',action:'keys'},
  organ:{at:[4.15,deck,-14.05,-.5],caption:'Playing the organ',action:'keys'},
  voice:{caption:'Singing backup',action:'sing'}
 }
 const voices=[[-2.35,deck,-13.35,.1],[-3.4,deck,-13.6,.2],[-4.45,deck,-13.95,.32]]
 const spotOf=(part,i)=>part==='voice'?voices[i]:parts[part].at
 const spots=(()=>{const out=[];for(const [r,n,w] of [[5.55,6,.72],[7.1,9,.8],[8.7,11,.82]])for(let j=0;j<n;j++){const a=(j-(n-1)/2)/((n-1)/2)*w;out.push([r*sin(a)+.24*sin(j*7.1+r*3),lawn+.05,-14.3+r*cos(a)+.26*cos(j*5.3+r),a+PI])}
  // The middle fills up first, so a small town still has a full front row.
  return out.sort((p,q)=>abs(p[0])*.7+p[2]-abs(q[0])*.7-q[2])})()
 const free=c=>c.state&&c.greenSlot==null&&!c.aboard&&!c.delivery&&!c.lockstep&&!c.h?.toddler&&!c.state.boat&&c.plan?.seat?.place?.k!==landingStop&&c.plan?.seat?.place?.k!==arcadeStop&&!(partyOn&&c.partyRoute)&&!(sceneVisit&&(sceneVisit.a===c||sceneVisit.b===c))
 const who=id=>{const c=guestKey.get(id);return c&&!c.h?.toddler&&actors.includes(c)?c:null}
 // Who should be playing now. The band changes hands every six songs, during the bows.
 function players(s){
  const turn=Math.floor((s+9)/SHIFT),used=new Set([data.lead]),out=[{part:'lead',id:data.lead,n:0}];let n=0
  for(const {part,ids} of data.band){
   const here=ids.filter(who);let id=''
   for(let k=0;k<here.length&&!id;k++){const q=here[(turn+k)%here.length];if(!used.has(q))id=q}
   used.add(id);out.push({part,id,n:part==='voice'?n++:0})
  }
  return out
 }
 // Each place in the crowd changes hands every sixteen minutes, one place at a time.
 function dancers(s,taken){
  const list=data.crowd.filter(who),n=min(SPOTS,Math.floor(list.length/2));if(n<1)return []
  return Array.from({length:min(n,ROOM)},(_,i)=>{const id=list[(i+n*Math.floor((s+i*STAY/n)/STAY))%list.length];return taken.has(id)?'':id})
 }
 // The way over: along the town's own footpaths, across the grass, and up the steps.
 function walkOver(c,to,stairs){
  if(still())return null
  try{
   const from=c.state,near=walkingMap.points.filter(q=>!q.place).reduce((u,v)=>walkingMap.dist(v,from)<walkingMap.dist(u,from)?v:u),gate=walkingMap.places.find(p=>p.k===36)?.gate,k=stairs<0?-1:1
   const points=[{x:from.x,y:from.y,z:from.z},near,...(gate?walkingMap.route(near,gate):[]),...(stairs?[world(k*6.6,lawn,-9.8),world(k*4.35,lawn,-10.8),world(k*4.35,deck,-12.5)]:[]),to],marks=[0]
   for(let i=1;i<points.length;i++)marks.push(marks[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
   return {points,marks,since:t,speed:3.4+chance(c.privateKey)*.7,flat:points.length-(stairs?3:1)}
  }catch{return null}
 }
 function along(w){
  const d=max(0,(t-w.since)*w.speed),{points,marks}=w;if(d>=marks.at(-1))return null
  let i=1;while(marks[i]<=d)i++
  const a=points[i-1],b=points[i],f=(d-marks[i-1])/max(.001,marks[i]-marks[i-1]),x=mix(a.x,b.x,f),z=mix(a.z,b.z,f)
  return {x,z,y:i<w.flat?max(mix(a.y,b.y,f),landY(x,z)+.105):mix(a.y,b.y,f),a:Math.atan2(b.x-a.x,b.z-a.z),speed:w.speed,dist:d,action:'walk',caption:'Heading to the concert',loc:'Town Green',programme:'liveband'}
 }
 const leave=q=>{if(q?.c&&q.c.greenSlot===q.slot)delete q.c.greenSlot}
 // Sends people where they should be. `settled` puts everyone straight in place, for a
 // page that opens with the music already playing.
 function cast(settled){
  const s=clock(),want=players(s),keep=new Set(want.map(p=>p.id))
  band=want.map((p,i)=>{
   const slot=BASE+i,old=band[i],hand=waiting[i]
   if(old?.c&&(old.id===p.id||!who(old.id))){if(old.id===p.id&&actors.includes(old.c)){if(hand){leave(hand);waiting[i]=null}return old}}
   const c=who(p.id)
   if(hand&&hand.id!==p.id){leave(hand);waiting[i]=null}
   if(!c)return old?.c&&actors.includes(old.c)?old:{...p,slot,c:null}
   for(const q of crowd)if(q?.c===c){leave(q);q.c=null}
   if(settled&&!(sceneVisit&&(sceneVisit.a===c||sceneVisit.b===c))){leave(old);delete c.greenSlot;return {...p,slot,c}}
   // The next player sets off while the last one is still playing, and takes over on arrival.
   if(!waiting[i]&&free(c)){const [x,y,z,a]=spotOf(p.part,p.n),to=world(x,y,z,a);waiting[i]={...p,slot:BASE+20+i,c,walk:walkOver(c,to,p.part==='voice'?-1:1)};c.greenSlot=BASE+20+i}
   if(waiting[i]&&(!waiting[i].walk||!along(waiting[i].walk))){const next=waiting[i];waiting[i]=null;leave(old);next.c.greenSlot=slot;return {...p,slot,c:next.c}}
   return old||{...p,slot,c:null}
  })
  for(const q of band)if(q.c)keep.add(q.id)
  const ids=dancers(s,keep)
  for(const q of crowd.slice(ids.length))leave(q)
  crowd=ids.map((id,i)=>{
   const slot=BASE+40+i,old=crowd[i]
   if(old?.c&&old.id===id&&actors.includes(old.c))return old
   const c=id&&who(id)
   if(!c){leave(old);return {id,slot,c:null,i}}
   if(crowd.some(q=>q&&q!==old&&q.c===c))return old||{id,slot,c:null,i}
   if(settled&&!(sceneVisit&&(sceneVisit.a===c||sceneVisit.b===c))){leave(old);delete c.greenSlot;return {id,slot,c,i}}
   if(!free(c))return old?.c?old:{id,slot,c:null,i}
   leave(old);const [x,y,z,a]=spots[i];c.greenSlot=slot;return {id,slot,c,i,walk:walkOver(c,world(x,y,z,a),0)}
  })
  hold()
 }
 const everyone=()=>[...band,...waiting,...crowd].filter(q=>q?.c)
 // The ordinary shows sometimes hand out places of their own. Those wait until we're done.
 function hold(){
  const mine=new Map(everyone().map(q=>[q.c,q.slot]))
  for(const c of actors){if(c.offGreen)delete c.offGreen;const slot=mine.get(c);if(slot!=null)c.greenSlot=slot;else if(c.greenSlot!=null)delete c.greenSlot}
  const fresh=stageSet.children.filter(q=>q!==set&&q.visible);if(fresh.length){behind=fresh;for(const q of fresh)q.visible=false}
  if(greenSet!==set){wasGreen=greenSet;greenSet=set}
 }
 function begin(){
  const {u,d,h}=greenPlan,[x,z]=xy(u,d);ground={x,y:h,z};base=stageSet
  stage??=build();set=stage.root;set.visible=true;running=true
  cast(real-seen<5)
 }
 function finish(){
  for(const q of everyone())leave(q)
  band=[];waiting=[];crowd=[];running=false;set.visible=false
  for(const q of behind)q.visible=true
  behind=[];greenSet=wasGreen;for(const {g} of worn.values())g.visible=false
  plain.recast();stopSong();say()
 }
 // Once a frame. True while the concert has the Green.
 function step(){
  if(!seen&&actors.length)seen=real||.001
  const open=!!data&&actors.length>0&&!!stageSet&&!!who(data.lead)&&clock()>=0&&Date.now()+skew<data.end
  if(running&&!open)finish()
  if(open&&!running&&!meeting)begin()
  if(real-said>.4){said=real;say();tune()}
  if(!running)return false
  if(meeting)return true
  now_=moment()
  if(real-checked>1){checked=real;cast(false)}else hold()
  for(const {g} of worn.values())g.visible=false
  stage.step(now_,still()?.8:t)
  return true
 }
 function state(slot){
  const q=slot>=BASE+40?crowd[slot-BASE-40]:slot>=BASE+20?waiting[slot-BASE-20]:band[slot-BASE],here={loc:'Concert on the Green',programme:'liveband'}
  if(!q||!running)return {...world(0,lawn,14),action:'idle',...here}
  if(q.walk){const w=along(q.walk);if(w)return w;if(slot<BASE+20||slot>=BASE+40)q.walk=null}
  if(slot>=BASE+40){const [x,y,z,a]=spots[q.i];return {...world(x,y,z,a),action:'dance',caption:'Dancing at the concert',...here}}
  const {caption,action}=parts[q.part],[x,y,z,a]=spotOf(q.part,q.n)
  return {...world(x,y,z,a),action,caption,onStage:true,band:q.part,n:q.n,...here}
 }

 // ---- How they move ----
 // Instruments are full size and stay with whoever is playing, a copy for each person.
 const worn=new Map()
 function wear(c,kind){
  let w=worn.get(c);if(w&&w.kind!==kind){w.g.removeFromParent();w.hat?.removeFromParent();for(const s of w.held||[])s.removeFromParent();w=null}
  if(!w){w={kind,...outfit[kind](c.h)};w.g.traverse(m=>{if(m.isMesh)m.castShadow=false});worn.set(c,w)}
  w.g.visible=true;return w
 }
 function perform(c,a,time){
  const h=c.h
  if(a.action==='walk'){pose(h,time,'walk',a.x,a.y,a.z,a.a,...gaitStep(c,a,time));return}
  const m=now_||moment(),{b,p,bounce,bows,chorus,soft,solo}=m,q=c.greenSlot-BASE,quiet=still()
  const arm=(j,x,y,z,px=.8,py=-.8,pz=-.3)=>reachArm(h.arms[j],V((2*j-1)*x,y,z),V((2*j-1)*px,py,pz))
  const sit=a.band==='drums'
  pose(h,quiet?1:time+q*1.7,sit?'sit':'idle',a.x,a.y,a.z,a.a);h.cup.visible=false;h.obj.rotation.y=a.a
  if(!a.band){
   // The crowd: five ways to dance, all to the same beat, and a cheer when the song ends.
   const key=chance(c.privateKey),off=(key-.5)*.5,style=Math.floor(key*5),bb=b+off,s=sin(bb*PI/2),lift=abs(s),tall=.85+.4*chance('tall'+c.privateKey)
   if(bows){h.obj.position.y+=.13*max(0,sin(b*PI/2+q));if(q%3)clap(h,arm,b*1.4+key*3);else for(let j=0;j<2;j++)arm(j,.36,1+.07*sin(b*3+j),.1,.2,-.1);return}
   h.obj.position.y+=(.055+.05*chorus)*lift*(1-soft*.7)
   h.upper.rotation.z=.09*s;h.head.rotation.z=-.05*s;h.head.rotation.x=-.12+.05*lift
   const up=chorus*(key>.35?1:.25),knee=(j,r,k)=>{h.legs[j].rotation.x=r;h.legs[j].parts.knee.rotation.x=k;h.legs[j].parts.foot.rotation.x=-r-k}
   if(soft>.5){const w=sin(b*PI/4+off);h.upper.rotation.z=.16*w;h.head.rotation.z=.08*w;for(let j=0;j<2;j++)arm(j,.3-.12*w*(2*j-1),.98*tall-.1,.12,.2,-.2);return}
   if(style===0){const w=sin(bb*PI/2);h.obj.rotation.y+=.42*w;h.upper.rotation.y=-.75*w;h.obj.position.y-=.05;for(let j=0;j<2;j++){arm(j,.3,.3+.1*w*(2*j-1),.36);knee(j,-.42,.72+.12*w*(2*j-1))}}
   else if(style===1){clap(h,arm,b);h.upper.rotation.z=.12*s}
   else if(style===2){for(let j=0;j<2;j++){const k=max(0,s*(2*j-1));knee(j,-.75*k,1.15*k);arm(1-j,.28,.28+.3*k,.36)}}
   else if(style===3){const w=sin(bb*PI/4);h.obj.position.x+=.16*w*cos(a.a);h.obj.position.z-=.16*w*sin(a.a);h.upper.rotation.y=.35*w;for(let j=0;j<2;j++)arm(j,.42,.34+.16*s*(2*j-1),.24)}
   else{h.upper.rotation.x=.08*lift;arm(1,.36,.95+.1*lift,.12,.2,-.1);arm(0,.3,.2,.3)}
   if(up>.3&&style!==1)for(let j=0;j<2;j++)if(j||key>.6)arm(j,mix(.34,.3+.1*s,up),mix(.5,1.02+.06*lift,up),mix(.3,.1,up),.2,-.1)
   return
  }
  const w=wear(c,a.band),nod=.09*cos(b*PI)
  if(w.shake)w.shake.visible=a.n===1
  if(bows&&!sit){
   // A deep bow, then a wave.
   const u=m.v-(score?.length||229),low=curve(u/.7)*curve((3.4-u)/.8)
   h.upper.rotation.x=.72*low;h.head.rotation.x=.25*low
   if(a.band==='lead'||a.band==='guitar'){arm(1,.42,.44,.36);u>3.6?arm(0,.44,1+.05*sin(time*7),.1,.3,-.1):arm(0,.1,.2,.4)}
   else{arm(0,.34,.1,.3);u>3.6?arm(1,.44+.08*sin(time*7),1,.1,.3,-.1):arm(1,.34,.1,.3)}
   return
  }
  h.upper.rotation.set(.03,0,.045*p);h.head.rotation.set(nod*.5,0,-.03*p)
  if(a.band==='lead'){
   // Walking bass: a pluck on every beat, and the fretting hand travels the neck.
   const reach=.5+.5*sin(b*PI/8+sin(b*PI/16)*2),far=.42+.2*reach,on=m.spoken>.5
   h.obj.position.y+=.03*bounce
   if(on){arm(0,.42+.06*sin(b*.7),.5+.12*sin(b*.9),.4);h.head.rotation.set(-.04+.05*sin(b*1.3),.22*sin(b*.31),0)}
   else arm(0,.02,.13+.035*(b%1+1)%1*.6+.02*sin(b*PI*2),.47)
   arm(1,far,.29+.36*(far-.2),.38)
   h.upper.rotation.set(mix(.02,-.13,solo),mix(.1*sin(b*PI/16),.25*sin(b*PI/8),solo),mix(.04*p,.1*p,solo))
   if(solo>.2){h.obj.rotation.y+=.3*solo*sin(b*PI/16);h.head.rotation.set(mix(0,.2,solo)+nod,.2*solo,.06*p);const k=max(0,p);h.legs[1].rotation.x=-.35*k*solo;h.legs[1].parts.knee.rotation.x=.6*k*solo;h.legs[1].parts.foot.rotation.x=-.25*k*solo}
   else if(!on)h.head.rotation.set(-.07+.04*cos(b*PI),.12*sin(b*PI/8),.05*sin(b*PI/4))
  }else if(a.band==='guitar'){
   const s=sin(b*PI)
   arm(0,.03,.16+.09*s,.46);arm(1,.5+.07*Math.floor(b/8%3),.42+.03*Math.floor(b/8%3),.35)
   h.obj.position.y+=.035*bounce;h.obj.rotation.y+=.16*sin(b*PI/8);h.head.rotation.x=.08+nod;h.legs[0].parts.foot.rotation.x+=-.2*max(0,p)
  }else if(a.band==='organ'){
   const u=sin(b*PI/8)
   arm(0,.24-.05*u,.12+.05*abs(sin(b*PI/2)),.55);arm(1,.24+.05*u,.12+.05*abs(cos(b*PI/2)),.55)
   h.upper.rotation.set(.12+.05*abs(p),.1*u,.07*p);h.head.rotation.set(.06+nod,-.25+.12*u,0);h.obj.position.y+=.02*bounce
  }else if(sit){
   // Hat on every beat, snare on two and four, crash into each chorus.
   const f=(b%1+1)%1,down=1-abs(1-f*2),even=Math.floor(b)%2,snare=even?f:1,crash=(score?.chorus||[]).some(([x])=>m.v>x-.2&&m.v<x+.5)&&!quiet
   if(bows){h.upper.rotation.x=.05;arm(1,.42,1+.05*sin(time*7),.1,.3,-.1);arm(0,.3,.12,.4);return}
   arm(0,crash?.5:.3,crash?.85:.25+.13*down,.42);arm(1,crash?.5:.12,crash?.85:.17+.36*curve(snare<.35?snare/.35:(1-snare)/.65)*(even?1:.5),.45)
   h.upper.rotation.set(.06+.03*p,.09*sin(b*PI/4),.04*p);h.head.rotation.set(.06+nod*1.3,.2*sin(b*PI/16),.05*p)
   h.legs[0].rotation.x+=.05*max(0,p)
  }else{
   // Backing singers step together and answer the chorus.
   const s=sin(b*PI/2),k=chorus,j=a.n%2?1:-1
   h.obj.rotation.y+=.2*sin(b*PI/4);h.obj.position.y+=.045*bounce;h.upper.rotation.z=.1*s;h.head.rotation.set(-.06,.1,-.06*s)
   for(let i=0;i<2;i++){const z=max(0,s*(2*i-1));h.legs[i].rotation.x=-.3*z;h.legs[i].parts.knee.rotation.x=.5*z;h.legs[i].parts.foot.rotation.x=-.2*z}
   arm(0,.13,.56,.3,.9,-.9)
   if(a.n===1){const y=mix(.5,.86,max(solo,chorus))+.08*sin(b*PI);arm(1,.38,y,.32);w.shake.position.set(.4,y+.04,.36);w.shake.rotation.z=.4*sin(b*PI)}
   else if(solo>.4){h.upper.rotation.y=.35;arm(1,.38,.8+.12*bounce,.2,.3,-.1)}
   else arm(1,mix(.36,.5,k),mix(.2+.08*s,.62+.36*max(0,s),k),mix(.32,.24,k),.5,-.5)
  }
 }
 const clap=(h,arm,b)=>{const w=.055+.15*abs(sin(b*PI/2+PI/2));for(let j=0;j<2;j++)arm(j,w,.5,.42)}

 // ---- Instruments ----
 const wood='#7a4128',pine='#b9773f',brass='#ffbf52',cream='#fff0cf',night='#1b1830',red='#c4202f',teal='#0f8f8a',forest='#1f6b45',steel='#cfd6e2'
 const shiny=(c,r=.28,m=.1)=>{const key='shiny'+c+r+m;if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}));return cache.get(key)}
 // A body cut from a flat outline, a little rounded at the edge.
 function slab(p,c,pts,depth,z=0){const s=new T.Shape();s.moveTo(...pts[0]);s.splineThru([...pts.slice(1),pts[0]].map(q=>new T.Vector2(...q)));const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:18});return geo(p,g,c,0,0,z)}
 function strung(h,{body,plate,long,neck,strings,outline}){
  // The neck points to the player's left, tilted up, the way a right-hander holds it.
  const g=group(h.upper,-.05,.17,.35);g.rotation.set(-.12,-.1,.4);const k=group(g)
  slab(k,shiny(body),outline,.07,-.05);slab(k,shiny(plate,.45,0),[[-.1,-.13],[.08,-.15],[.2,-.07],[.19,.06],[.05,.04],[-.08,.07]],.004,.04)
  box(k,neck,.2+long/2,.0,.052,long,.075,.035);box(k,'#2c1a14',.2+long/2-.03,0,.074,long-.05,.068,.012)
  for(let i=1;i<9;i++)box(k,steel,.2+long*(1-Math.pow(.88,i)),0,.082,.007,.066,.004)
  for(const i of [3,5,7])ball(k,cream,.2+long*(1-Math.pow(.88,i-.5)),0,.083,.011,.011,.004)
  slab(k,neck,[[.2+long,-.045],[.4+long,-.035],[.42+long,.05],[.33+long,.1],[.2+long,.05]],.02,.03)
  for(let i=0;i<strings;i++){ball(k,steel,.25+long+.045*i,.1-.004*i,.045,.017,.025,.017);line(k,steel,[-.17,.026-.052*i/(strings-1),.085],[.24+long,.026-.052*i/(strings-1),.09],strings===4?.0045:.003,strings===4?.0045:.003,5)}
  box(k,night,.02,0,.062,.05,.09,.02,.006);box(k,shiny(steel,.25,.7),-.17,0,.062,.05,.1,.022,.006);for(let i=0;i<2;i++)ball(k,cream,-.02+.08*i,-.13,.062,.018,.018,.016)
  // Strap, over the far shoulder.
  path(h.upper&&k,red,[[-.3,.05,-.02],[-.24,.34,-.12],[-.02,.5,-.28],[.22,.42,-.36],[.34,.16,-.2],[.27,.06,-.02]],.018)
  batchFacade(k);for(const m of k.children)m.material=m.material.clone();return g
 }
 const horns=s=>[[-.29,-.05],[-.25,-.19],[-.08,-.21],[.05,-.16],[.16,-.2],[.27,-.17],[.24,-.09],[.19,-.04],[.2,.05],[.31,.1],[.33,.18],[.2,.2],[.06,.15],[-.08,.21],[-.24,.2]].map(([x,y])=>[x*s,y*s])
 const curvy=[[-.3,0],[-.25,-.19],[-.08,-.22],[.03,-.15],[.13,-.18],[.23,-.13],[.2,-.05],[.21,.05],[.22,.14],[.12,.18],[.03,.15],[-.08,.22],[-.25,.19]]
 const outfit={
  lead(h){
   const g=strung(h,{body:red,plate:cream,long:1,neck:'#c98b4a',strings:4,outline:horns(1.36)})
   // A spy's hat, with a sprig of holly in the band.
   const hat=group(g);hat.removeFromParent();h.head.add(hat);const felt='#3a3550';fedora(hat,felt)
   return {g,hat}
  },
  guitar(h){return {g:strung(h,{body:teal,plate:cream,long:.62,neck:'#c98b4a',strings:6,outline:curvy})}},
  organ(h){return {g:group(h.upper)}},
  drums(h){const g=group(h.upper),held=h.arms.map(q=>{const s=group(q.wrist);line(s,'#e8c58d',[0,-.02,.02],[0,-.05,.4],.013,.009,7);ball(s,'#e8c58d',0,-.05,.41,.018);return s});return {g,held}},
  voice(h){const g=group(h.upper),shake=group(g,.36,.6,.38),r=ring(shake,'#e7b55c',0,0,0,.12,.02);r.rotation.y=.5;for(let i=0;i<6;i++)ball(shake,shiny(steel,.2,.8),.12*cos(i*1.047),.12*sin(i*1.047),0,.024,.024,.01);return {g,shake}}
 }
 function fedora(q,c){const p=group(q,0,.17,.0);p.rotation.set(-.06,0,.07);p.scale.setScalar(1.14);tube(p,c,0,0,0,.33,.025,.33,30).scale.z=1.12;tube(p,c,0,.1,0,.225,.2,.195,24).scale.z=1.08;ball(p,c,0,.2,0,.195,.045,.21);tube(p,red,0,.045,0,.229,.055,.223,24).scale.z=1.09;for(const s of [-1,1])ball(p,'#2f8f4f',.2+.02*s,.06,.1+.05*s,.03,.05,.05);ball(p,'#ff3b46',.23,.065,.1,.024)}

 // ---- The stage ----
 const glowing=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 let round;const soft_=(c,o)=>{if(!round){const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),f=g.createRadialGradient(64,64,6,64,64,64);f.addColorStop(0,'#fff');f.addColorStop(.55,'#8a8a8a');f.addColorStop(1,'#000');g.fillStyle=f;g.fillRect(0,0,128,128);round=texture(cv)}const m=glowing(c,o);m.map=round;return m}
 // Still scenery becomes one or two meshes, so the whole stage costs a handful of draws.
 // What stands under the bandshell's roof stays dry: a fresh copy of its paint has no snow on it.
 function solid(p,dry=false){const g=group(p);return {g,done(){batchFacade(g);for(const m of g.children){m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial;if(dry)m.material=m.material.clone()}}}}
 function beam(p,x,z,c,r,top){
  const g=group(p),m=new T.Mesh(new T.ConeGeometry(r,1,28,1,true),glowing(c,.16)),pool=new T.Mesh(new T.CircleGeometry(r*1.5,32),soft_(c,.3));pool.rotation.x=-PI/2;g.add(m,pool)
  return (tx,ty,tz,power)=>{const from=V(x,top,z),to=V(tx,ty,tz),d=from.sub(to);m.position.copy(to).addScaledVector(d,.5);m.scale.set(1,d.length(),1);m.quaternion.setFromUnitVectors(Y,d.normalize());pool.position.set(tx,ty+.03,tz);const lit=.3+.7*darkness;m.material.opacity=.15*power*lit;pool.material.opacity=.55*power*lit}
 }
 // The backdrop is painted once: a sunburst, the iris from a spy film, and the title.
 function backdrop(){
  const cv=document.createElement('canvas');cv.width=1536;cv.height=640;const g=cv.getContext('2d'),W=1536,H=640,cx=768,cy=410,disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(cx,cy,r,0,tau);g.fill()}
  g.fillStyle='#0b5f66';g.fillRect(0,0,W,H)
  for(let i=0;i<28;i++){g.fillStyle=i%2?'#0f8f8a':'#0a4b57';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,1100,i*tau/28,(i+1)*tau/28);g.fill()}
  for(const [r,c] of [[292,'#ffcf5c'],[262,'#e2512f'],[226,'#fff0cf'],[190,'#c4202f'],[150,'#fff0cf']])disc(r,c)
  g.textAlign='center';g.textBaseline='middle'
  const words=String(data.title).toUpperCase();let size=126;const font=()=>g.font='900 '+size+'px "Arial Black","Avenir Next Condensed",Impact,system-ui,sans-serif';font();while(g.measureText(words).width>1330){size-=4;font()}
  g.lineJoin='round';g.lineWidth=26;g.strokeStyle='#1b1830';g.strokeText(words,cx+4,122);g.fillStyle='#fff0cf';g.fillText(words,cx,116)
  // Snow, so nobody forgets the season.
  for(let i=0;i<90;i++){const x=chance('sx'+i)*W,y=chance('sy'+i)*H;if(Math.hypot(x-cx,y-cy)<300||y<160&&abs(x-cx)<680)continue;g.fillStyle='rgba(255,255,255,'+(.35+.5*chance('so'+i))+')';g.beginPath();g.arc(x,y,2+4*chance('sr'+i),0,tau);g.fill()}
  return texture(cv)
 }
 function tree(p,x,y,z,s){tube(p,wood,x,y+.12*s,z,.09*s,.26*s,.09*s,8);for(let i=0;i<4;i++)geo(p,new T.ConeGeometry((.62-.13*i)*s,.62*s,14),i%2?'#1c5f3f':forest,x,y+(.48+.36*i)*s,z);geo(p,new T.OctahedronGeometry(.13*s),hot('#ffd75c',1.5),x,y+2*s,z)}
 function build(){
  const root=group(base),fixed=solid(root,true),p=fixed.g,open=solid(root),o_=open.g,H=greenPlan.deckH,Z=greenPlan.deckZ,back=Z-.62,high=4.05
  // Backdrop with a red and gold frame, and curtains drawn to the sides.
  box(p,night,0,H+high/2,back-.06,9.5,high+.1,.08);geo(root,new T.PlaneGeometry(9.3,high-.1),new T.MeshStandardMaterial({map:backdrop(),roughness:.85,emissive:'#ffffff',emissiveIntensity:.16}),0,H+high/2,back+.0).receiveShadow=true
  root.children.at(-1).material.emissiveMap=root.children.at(-1).material.map
  box(p,red,0,H+high+.08,back+.02,10.1,.22,.3,.04);for(const s of [-1,1]){tube(p,brass,s*4.95,H+high/2+.05,back+.05,.1,high+.3,.1,12);ball(p,brass,s*4.95,H+high+.32,back+.05,.17)
   for(let i=0;i<5;i++){const f=tube(p,i%2?red:'#8f1424',s*(4.78-i*.13),H+high/2,back+.14+(i%2?.06:0),.09,high-.1,.075,8);f.scale.z=.8}ball(p,brass,s*4.55,H+1.35,back+.26,.13,.09,.09)}
  // A garland along the top, and swags of green along the front edge.
  for(let i=0;i<38;i++){const u=i/37,x=(u-.5)*9.7;ball(p,i%2?'#1c5f3f':forest,x,H+high+.02-.1*abs(sin(u*PI*5)),back+.22,.17,.11,.13)}
  for(let i=0;i<46;i++){const u=i/45,x=(u-.5)*9.4;ball(o_,i%2?'#1c5f3f':forest,x,H-.04-.2*abs(sin(u*PI*6)),-11.38-.045*x*x,.14,.1,.1)}
  for(let i=0;i<=6;i++){const x=(i/6-.5)*9.4;for(const s of [-1,1])ball(o_,red,x+s*.12,H-.07,-11.26-.045*x*x,.12,.085,.06);ball(o_,brass,x,H-.07,-11.2-.045*x*x,.05)}
  // Rugs, the drum riser and the way up.
tube(p,night,0,H+.12,-12.6,.98,.24,.98,40);tube(p,brass,0,H+.24,-12.6,1,.03,1,40);tube(p,red,0,H+.247,-12.6,.92,.03,.92,40);tube(p,cream,0,H+.25,-12.6,.68,.03,.68,36);tube(p,red,0,H+.253,-12.6,.55,.03,.55,36)
  tube(p,night,0,H+.26,-14.88,1.62,.52,1.62,40);tube(p,brass,0,H+.52,-14.88,1.64,.03,1.64,40);tube(p,teal,0,H+.525,-14.88,1.52,.035,1.52,40)
  for(const s of [-1,1])for(let j=0;j<3;j++)box(o_,j%2?pine:wood,s*4.35,lawn+(H-lawn)*(j+.5)/3-.04,-11.3-j*.42,1.15,(H-lawn)/3,.42)
  // Amplifiers and speakers.
  for(const [x,z,c,a] of [[1.95,-14.55,teal,-.05],[-1.95,-14.6,red,.05]]){const g=groupRot(p,x,H,z,a);box(g,c,0,.52,0,1,1,.45,.05);box(g,'#d9c39a',0,.42,.23,.86,.68,.02,.02);box(g,night,0,.88,.23,.86,.16,.02);for(let i=0;i<5;i++)ball(g,brass,-.3+i*.15,.88,.25,.028)}
  for(const s of [-1,1]){const g=groupRot(o_,s*6.05,lawn,-12.75,-s*.16);for(let j=0;j<2;j++){box(g,night,0,.62+j*1.24,0,1,1.2,.75,.05);const c=tube(g,'#3f3b5c',0,.5+j*1.24,.38,.33,.04,.33,24);c.rotation.x=PI/2;const d=tube(g,steel,0,.5+j*1.24,.41,.11,.03,.11,16);d.rotation.x=PI/2;const e=tube(g,'#3f3b5c',0,1+j*1.24,.38,.13,.03,.13,18);e.rotation.x=PI/2}}
  tree(o_,-7.15,lawn,-12.1,1.35);tree(o_,7.15,lawn,-12.1,1.35);tree(o_,-8.1,lawn,-11,.85);tree(o_,8.1,lawn,-11,.85)
  for(const [x,z,c] of [[-6.6,-11.1,red],[-7.35,-10.9,brass],[6.65,-11.1,teal],[7.3,-10.85,red]]){box(o_,c,x,lawn+.22,z,.44,.42,.44,.03);box(o_,cream,x,lawn+.22,z,.09,.43,.45);box(o_,cream,x,lawn+.22,z,.45,.43,.09);for(const s of [-1,1])ball(o_,cream,x+s*.08,lawn+.47,z,.09,.05,.05)}
  // Microphones: one on a stand for the lead and one for each singer.
  for(const [i,[x,y,z,a]] of [parts.lead.at,...voices].entries()){const g=groupRot(p,x,y-.034,z,a),up=1.77,out=i?-.42:-.6;tube(g,night,out,.03,.42,.2,.04,.2,20);line(g,steel,[out,0,.42],[out,up-.22,.42],.018);line(g,steel,[out-.12,up-.28,.42],[-.05,up-.02,.42],.014);line(g,steel,[-.09,up-.03,.42],[-.02,up,.4],.026);ball(g,night,0,up+.01,.39,.058)}
  organAt(groupRot(p,...parts.organ.at));kit_(group(p,0,H+.52,-14.45))
  fixed.done();open.done()
  // Bulbs around the frame and along the front, chasing each other on the beat.
  const at=[];for(let i=0;i<34;i++)at.push([-4.95+9.9*i/33,H+high+.24,back+.2,.075]);for(const s of [-1,1])for(let i=0;i<13;i++)at.push([s*5.12,H+.25+i*.3,back+.16,.075]);for(let i=0;i<25;i++){const x=-4.7+9.4*i/24;at.push([x,H+.06,-11.8-.045*x*x,.07])}
  for(const [x,y,z,s] of [[-7.15,lawn,-12.1,1.35],[7.15,lawn,-12.1,1.35],[-8.1,lawn,-11,.85],[8.1,lawn,-11,.85]])for(let i=0;i<16;i++){const u=i/16,a=i*2.4;at.push([x+(.62-.5*u)*s*sin(a),y+(.32+1.5*u)*s,z+(.62-.5*u)*s*cos(a),.055])}
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({toneMapped:false}),at.length),o=new T.Object3D(),tint=new T.Color(),colours=['#ff4455','#ffd36a','#4fe08a','#58c8ff','#ffb04a']
  at.forEach(([x,y,z,r],i)=>{o.position.set(x,y,z);o.scale.setScalar(r);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix)});bulbs.frustumCulled=false;root.add(bulbs)
  const lights=[beam(root,-5.2,-15,'#ff5a4d',.9,5.6),beam(root,-2.7,-15,'#ffd36a',.8,5.6),beam(root,2.7,-15,'#4fe0d0',.8,5.6),beam(root,5.2,-15,'#6fa8ff',.9,5.6)],star=beam(root,-3.4,-9.4,'#fff0c4',.78,6.6)
  // Confetti for the end of the song.
  const flakes=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),130),paper=['#ff5d73','#ffcf4d','#54d6c4','#7aa8ff','#fff3d0'];flakes.frustumCulled=false;for(let i=0;i<130;i++)flakes.setColorAt(i,tint.set(paper[i%5]));root.add(flakes)
  // Notes rise from the bass.
  const notes=Array.from({length:5},(_,i)=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.font='bold 56px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=7;g.strokeStyle='#1b1830';g.strokeText(i%2?'♫':'♪',32,34);g.fillStyle=['#fff3cf','#ffd36a','#ff9f8f'][i%3];g.fillText(i%2?'♫':'♪',32,34);const s=new T.Sprite(new T.SpriteMaterial({map:texture(cv),transparent:true,depthWrite:false,toneMapped:false}));s.renderOrder=6;root.add(s);return s})
  let shown=-1
  return {root,step(m,time){
   const {b,v,chorus,solo,soft,bows,hit}=m,tick=Math.floor(b)
   if(tick!==shown){shown=tick;at.forEach((q,i)=>{const lit=chorus>.4?(i+tick)%2===0:(i+tick)%3===0;tint.set(colours[i%5]).multiplyScalar(lit?1.7:.42);bulbs.setColorAt(i,tint)});bulbs.instanceColor.needsUpdate=true}
   const wide=.6+.4*chorus
   lights.forEach((l,i)=>l((i-1.5)*2.4+1.9*wide*sin(b*PI/16+i*1.7),H+.05,-13.3+.8*cos(b*PI/16+i),bows?.9:mix(.34+.24*chorus,.1,solo)*(soft>.5?.6:1)))
   star(0,H+.29,-12.55,bows?.8:.7+.3*solo)
   notes.forEach((s,i)=>{const u=(b/14+i/5)%1;s.visible=!bows&&m.spoken<.5;s.position.set((i%2?1:-1)*(.55+.5*u)+.12*sin(b*.6+i*2),H+1.15+1.75*u,-12.3);s.scale.setScalar(.36*(.6+.5*u));s.material.opacity=curve(u*6)*curve((1-u)*3)})
   const u=v-(score?.length||229),burst=u>=0&&u<11
   // The town makes its own snow, so all this adds is confetti when the song ends.
   flakes.visible=burst;if(burst)for(let i=0;i<130;i++){const a=chance('fa'+i),c=chance('fb'+i),d=chance('fc'+i)
    {const s=i%2?1:-1,x=s*5-s*(1+7.5*a)*(1-Math.exp(-1.6*u)),y=H+(2.6+3.4*c)*(1-Math.exp(-2.8*u))-max(0,u-.7)*(.45+.4*a);o.position.set(x+.2*sin(time*2+i),max(.2,y),-12.2+5*d*(1-Math.exp(-u)));o.rotation.set(time*3+i,time*2.2+i*2,i);o.scale.set(.09,.14,1).multiplyScalar(curve((11-u)/2))}
    o.updateMatrix();flakes.setMatrixAt(i,o.matrix);}
   flakes.instanceMatrix.needsUpdate=true
  }}
 }
 // A little red combo organ on crossed legs.
 function organAt(g){const y=.94;for(const s of [-1,1])for(const q of [-1,1])line(g,steel,[s*.62,0,.62+q*.26],[s*.62,y-.08,.62-q*.26],.025);box(g,shiny(red),0,y,.62,1.62,.2,.5,.05);box(g,cream,0,y+.105,.52,1.42,.02,.26);for(let i=0;i<15;i++)if(![2,6,9,13].includes(i))box(g,night,-.62+i*.0915,y+.125,.57,.045,.03,.15);box(g,night,0,y+.16,.8,1.5,.13,.14,.03);for(let i=0;i<9;i++)box(g,['#fff0cf','#ffbf52','#0f8f8a'][i%3],-.56+i*.14,y+.24,.76,.07,.04,.04);box(g,cream,0,y,.875,1.3,.05,.01)}
 // The drums, laid out around a seat at z -.57.
 function kit_(g){
  const shell=shiny(red,.3,.15),skin='#fff8ea',drum=(x,y,z,r,h,tx=0,tz=0)=>{const d=group(g,x,y,z);d.rotation.set(tx,0,tz);tube(d,shell,0,0,0,r,h,r,28);tube(d,skin,0,h/2,0,r*.97,.012,r*.97,28);ring(d,shiny(steel,.25,.8),0,h/2,0,r,.016,true);ring(d,shiny(steel,.25,.8),0,-h/2,0,r,.016,true)}
  const k=group(g,0,.42,.42);k.rotation.x=PI/2;tube(k,shell,0,0,0,.42,.42,.42,34);tube(k,skin,0,.215,0,.4,.01,.4,34);const hoop=ring(k,brass,0,.215,0,.42,.028,true);hoop.scale.setScalar(1);const st=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.11:.27,a=i*PI/5+PI/2;st[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}const star=geo(g,new T.ShapeGeometry(st),teal,0,.42,.645);star.rotation.z=0
  drum(-.24,.98,.3,.17,.2,.3);drum(.24,.98,.3,.19,.22,.3);drum(.62,.5,-.12,.24,.42);drum(-.42,.66,-.02,.21,.14)
  line(g,steel,[-.42,0,-.02],[-.42,.6,-.02],.02);line(g,steel,[0,.7,.35],[-.2,.95,.3],.018);line(g,steel,[0,.7,.35],[.2,.95,.3],.018)
  for(const [x,y,z,r,tx,tz] of [[-.82,.9,.12,.21,0,0],[-.82,.95,.12,.21,PI,0],[-.72,1.42,.38,.3,.28,.22],[.78,1.32,.36,.33,.26,-.24]]){const c=group(g,x,y,z);c.rotation.set(tx,0,tz);geo(c,new T.ConeGeometry(r,.05,30,1,true),shiny('#f0c04a',.22,.75),0,0,0).material.side=T.DoubleSide;ball(c,shiny('#f0c04a',.22,.75),0,.03,0,.05,.03,.05);line(g,steel,[x,0,z],[x,y+.05,z],.016)}
  tube(g,night,0,.36,-.6,.2,.09,.2,20);line(g,steel,[0,0,-.6],[0,.34,-.6],.03)
 }

 // ---- Listening ----
 // Nothing is fetched until someone taps. The song then joins in wherever the band is.
 let song=null,want=false,chip=null,near=false
 const place=()=>((Date.now()+skew-data.start)/1000)%data.cycle
 window.hushConcert=()=>{if(want)stopSong()}
 function listen(){
  want=true;bandstand?.sleep()
  if(!song){song=new Audio('/concert/song.m4a');song.loop=true;song.preload='auto';for(const e of ['playing','pause','waiting','error'])song.addEventListener(e,()=>say());song.addEventListener('loadedmetadata',()=>line_(true));song.addEventListener('playing',()=>line_(true))}
  try{song.currentTime=place()}catch{}
  song.play().catch(()=>{if(!document.hidden&&!window.nightRest&&song?.error){want=false;stopSong()}say()});say()
 }
 function stopSong(){want=false;if(song){song.pause();song.removeAttribute('src');song.load();song=null}say()}
 // Small drifts are eased away by playing a hair faster or slower. Big ones jump.
 function line_(jump=false){
  if(!song||!data||song.readyState<1||song.seeking)return
  const c=data.cycle,off=((place()-song.currentTime)%c+c*1.5)%c-c/2
  if(abs(off)>(jump?.12:.4)){song.currentTime=(place()+.04)%c;song.playbackRate=1}else song.playbackRate=1+max(-.02,min(.02,off*.12))
 }
 function tune(){
  if(!song||!want)return
  const quiet=document.hidden||window.nightRest||!running
  if(quiet){if(!song.paused)song.pause()}
  else if(song.paused)song.play().catch(()=>{})
  else line_()
 }
 document.addEventListener('visibilitychange',()=>{if(song)tune()})
 function say(){
  if(!chip){
   if(!running)return
   const css=document.createElement('style');css.textContent='#concertBar{position:absolute;left:10px;top:54px;z-index:2;display:flex;gap:7px}#concertBar button{font:inherit;font-weight:650;border-radius:22px;background:#ffe0a0;color:#3a1d25;border:0;min-height:44px;padding:6px 15px;box-shadow:0 3px 14px #0006;cursor:pointer}#concertBar button:hover{background:#ffeec6}#concertBar [hidden]{display:none}#concertBar[hidden]{display:none}#concertHear[aria-pressed=true]{background:#1b1830;color:#ffe0a0}#concertHear[aria-pressed=true]:hover{background:#2d2850}#events.concert #programme,#events.concert #shuffle{display:none}'
   document.head.append(css);chip=document.createElement('div');chip.id='concertBar'
   const go=document.createElement('button'),hear=document.createElement('button');go.id='concertGo';hear.id='concertHear';go.type=hear.type='button';go.textContent='🎸 Concert'
   go.onclick=()=>$('east').click();hear.onclick=()=>want?stopSong():listen();chip.append(go,hear);$('stage').append(chip)
  }
  const go=$('concertGo'),hear=$('concertHear'),inside=!!room
  if(running){const [u,v]=coords(V(ground.x,ground.y+1.5,ground.z-8)),x=.5+(u-target.x)*target.z;near=!inside&&target.z>1.8&&max(abs(u-target.x),abs(v-target.y))<max(.09,.36/target.z)}
  // On a wide screen it sits beside the map's own buttons, clear of the place names below.
  const tools=innerWidth>760&&$('mapTools');chip.style.left=tools?tools.offsetLeft+tools.offsetWidth+8+'px':'';chip.style.top=tools?tools.offsetTop+'px':''
  chip.hidden=!on()||!!sceneVisit;go.hidden=near||inside;hear.hidden=!want&&!near
  const loading=want&&song&&(song.paused||song.readyState<3)&&!still(),text=want?'🔇 Turn off':'🔊 Listen'
  if(hear.textContent!==text)hear.textContent=text;hear.setAttribute('aria-pressed',String(want));hear.toggleAttribute('aria-busy',!!loading)
  $('events')?.classList.toggle('concert',running)
 }
 function frame(){const phone=innerWidth<=610;zoom(.5-(phone?9.5:9.5)/61.5,.5+(phone?12.4:13)/41,phone?5:2.8)}

 // The ordinary shows keep their own code. While the concert is on, these answer first.
 shows.prepare=time=>{if(!step())plain.prepare(time)}
 shows.state=i=>i>=BASE?state(i):plain.state(i)
 shows.poseGuest=(c,a,time)=>c.greenSlot>=BASE?perform(c,a,time):plain.poseGuest(c,a,time)
 shows.step=time=>{if(!on())plain.step(time)}
 shows.frame=id=>on()?frame():plain.frame(id)
 const after=()=>{if(on()){hold();checked=-9}}
 shows.refresh=list=>{plain.refresh(list);after()}
 shows.recast=()=>{plain.recast();after()}
 shows.music=()=>{if(!on())plain.music()}
 // For checks: what is on, who is where, and how far the music is from the band.
 return {look:()=>({on:running,v:data&&running?clock()%data.cycle:null,band:band.map(q=>({part:q.part,id:q.id,here:!!q.c})),coming:waiting.filter(Boolean).map(q=>q.part),crowd:crowd.filter(q=>q.c).length,walking:crowd.filter(q=>q.walk).length,off:song&&!song.paused?song.currentTime-place():null})}
})()
window.concertNow=()=>townConcert.look()
