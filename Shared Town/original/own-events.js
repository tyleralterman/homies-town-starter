// Live events on the Town Green: a dance party, a talent show and a salon. events.mjs
// on the server says which one is on, when it started and who takes part. This file
// builds the three stages and works out where everyone is from the clock alone, so
// every screen shows the same moment. import.cjs pastes it in just before the Green's
// ordinary shows, which it takes over from while an event is on.
// It never invents anyone: the people are residents who are already in town, borrowed
// through greenSlot (100 and up) exactly as the ordinary shows borrow them.
const townEvents=(()=>{
 const BASE=100,DOORS=600,HOUR=3600,ACT=100,ENCORE=3500
 // What the card says about an act, its picture on the stand, and how it is played.
 // Modes are the town's own scenes. A few acts use a whole-body dance instead.
 const actBook={
  violin:['Playing the violin','the violin','🎻','violin'],cello:['Playing the cello','the cello','🎻','cello'],guitar:['Playing guitar','the guitar','🎸','guitar'],bass:['Playing bass','the bass','🎸','bass'],
  piano:['Playing the piano','the piano','🎹','synth'],drum:['Drumming','the drumming','🥁','drum'],conduct:['Conducting','the conducting','🎼','conduct'],rap:['Rapping','the rapping','🎤','mic'],sing:['Singing','the singing','🎤','mic'],
  tango:['Dancing tango','the tango','💃','tango'],ballet:['Dancing ballet','the ballet','🩰','','ballet'],breaking:['Breaking','the breaking','🕺','','Breaking'],contemporary:['Dancing','the dancing','💃','','sweep'],
  ribbon:['Dancing with a ribbon','the ribbon dance','🎀',''],dance:['Dancing','the dancing','🕺','','House dance'],
  juggle:['Juggling','the juggling','🤹','juggle'],hoop:['Spinning a hoop','the hoop tricks','🎪','circus'],clown:['Clowning around','the clowning','🎈','circus door'],magic:['Pulling a rabbit from a hat','the magic','🎩','hat'],
  puppet:['Giving a puppet show','the puppets','🧸','puppet'],comedy:['Telling jokes','the jokes','🎙️','mic'],improv:['Making up a scene','the improv','🎭','door pose point'],acting:['Performing a monologue','the monologue','🎭','point pose'],
  solo:['Performing a solo piece','the solo piece','🎭','freeze pose'],poetry:['Reading a poem','the poem','📜','read'],story:['Telling a story','the story','📖','treasure'],reading:['Reading from a novel','the reading','📖','read'],
  paint:['Painting live','the live painting','🎨','easel'],pottery:['Throwing a pot','the pottery','🏺','wheel'],paper:['Folding paper birds','the paper birds','🕊️','paper'],light:['Playing with light','the light show','💡','ripple'],
  perfume:['Blending a perfume','the perfume making','🌸','perfume'],film:['Shooting a scene live','the film shoot','🎬','clapper camera'],robot:['Showing off a robot','the robot','🤖','scrap'],cook:['Cooking on stage','the cooking','🍳','meal'],
  fence:['Showing some swordplay','the swordplay','🤺','fence'],yoga:['Balancing','the balancing','🤸','yoga balance'],taichi:['Practising tai chi','the tai chi','☯️','ground arc'],dj:['Playing records','the records','🎧','dj'],songs:['Choosing the songs','the songs','🎧','dj']
 }
 const musical=new Set(['violin','cello','guitar','bass','piano','drum','conduct','rap','sing'])
 const topicBook={poetry:['poetry','📜'],stories:['stories','📖'],books:['books','📚'],film:['film','🎬'],music:['music','🎵'],dance:['dance','💃'],theatre:['theatre','🎭'],art:['art','🎨'],design:['design','✏️'],buildings:['buildings','🏛️'],photographs:['photographs','📷'],robots:['robots','🤖'],ai:['AI','🧠'],software:['software','💻'],ocean:['the ocean','🌊'],climate:['the climate','🌍'],wildlife:['wildlife','🦉'],stars:['the stars','🔭'],science:['science','🧪'],philosophy:['big questions','🤔'],history:['history','🏺'],language:['languages','💬'],futures:['the future','🔮'],teaching:['how people learn','🍎'],games:['games','🎲'],food:['food','🍲'],gardens:['gardens','🌱'],craft:['making things by hand','🧶'],gathering:['bringing people together','🫖'],travel:['travel','🧭'],making:['building new things','🛠️']}
 const titles={dance:['🪩','Dance party'],talent:['🎪','Talent show'],salon:['🫖','Salon']}
 let data=null,skew=0,ground=null,hooks=null,running=null,stage=null,seats=[],seen=0,checked=-9,signature='',chip=null,quietClock=0
 const stages={}
 const clock=()=>data?(Date.now()+skew-data.start)/1000:-Infinity
 const chance=s=>storyRoll('event '+s)
 const on=()=>!!running
 window.setTownEvent=e=>{
  if(!e||!titles[e.kind]||!Number.isFinite(e.start)){
   // Signed out, or nothing to show: the Green goes back to its ordinary shows.
   if(running)finish();data=null;if(chip){chip.hidden=true;$('nextEvent').textContent=''}
   return
  }
  const drift=e.now-Date.now()
  if(!data||Math.abs(drift-skew)>1500)skew=drift
  if(running&&e.start!==running)finish()
  data=e;if(running)checked=-9;say()
 }

 // ---- Who is where ----
 // Only finished members are sent a cast. Without one, the Green keeps its ordinary shows.
 const company=()=>data.acts?{acts:data.acts,crowd:data.crowd||[]}:null
 const world=(x,y,z,a=0)=>{const {yaw}=greenPlan;return {x:ground.x+x*cos(yaw)+z*sin(yaw),y:ground.y+y,z:ground.z-x*sin(yaw)+z*cos(yaw),a:yaw+a}}
 const deck=greenPlan.deckH+.034,lawn=.174
 const free=c=>c.state&&!c.aboard&&!c.delivery&&!c.lockstep&&!c.h?.toddler&&!c.state.boat&&c.plan?.seat?.place?.k!==landingStop&&!(c.plan?.seat?.place?.k===arcadeStop)&&!(partyOn&&c.partyRoute)&&!(sceneVisit&&(sceneVisit.a===c||sceneVisit.b===c))
 function begin(){
  const cast=company();if(!cast)return
  for(const c of actors){delete c.greenSlot;delete c.offGreen}
  running=data.start;hooks.hide()
  stage=stages[data.kind]??=build(data.kind);stage.root.visible=true;greenSet=stage.root
  // A page that opens during an event finds everyone in place. One that was already
  // open sees them walk over.
  fill(cast,real-seen<4);say();card()
 }
 function fill(cast,settled){
  const was=new Map(seats.filter(s=>s.c).map(s=>[s.key,s]))
  signature=JSON.stringify([data.acts,data.crowd,actors.length])
  for(const s of seats)if(s.c)delete s.c.greenSlot
  seats=[...cast.acts.map((a,i)=>({key:a?.id,act:a,i})),...cast.crowd.map((p,j)=>({key:p.id,i:cast.acts.length+j}))]
  seats.lead=cast.acts.length;stage.dress?.(cast)
  for(const s of seats){
   s.at=-540+s.i*11;const old=was.get(s.key),c=s.key&&guestKey.get(s.key)
   if(c&&old&&old.c===c){s.c=c;s.walk=old.i===s.i?old.walk:null;c.greenSlot=BASE+s.i}
   else if(c&&settled&&clock()>=s.at&&!c.h?.toddler&&!(sceneVisit&&(sceneVisit.a===c||sceneVisit.b===c))){s.c=c;c.greenSlot=BASE+s.i}
  }
 }
 // The way over from wherever they are: along the town's own footpaths, then the grass.
 function walkOver(c,to){
  try{
   const from=c.state,near=walkingMap.points.filter(q=>!q.place).reduce((u,v)=>walkingMap.dist(v,from)<walkingMap.dist(u,from)?v:u),gate=walkingMap.places.find(p=>p.k===36)?.gate
   const points=[{x:from.x,y:from.y,z:from.z},near,...(gate?walkingMap.route(near,gate):[]),to],marks=[0]
   for(let i=1;i<points.length;i++)marks.push(marks[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
   return {points,marks,since:t,speed:3.3+chance(c.privateKey)*.7}
  }catch{return null}
 }
 function along(w,y=true){
  const d=Math.max(0,(t-w.since)*w.speed),{points,marks}=w
  if(d>=marks.at(-1))return null
  let i=1;while(marks[i]<=d)i++
  const a=points[i-1],b=points[i],f=(d-marks[i-1])/Math.max(.001,marks[i]-marks[i-1]),x=mix(a.x,b.x,f),z=mix(a.z,b.z,f)
  return {x,z,y:i<points.length-1?Math.max(mix(a.y,b.y,f),landY(x,z)+.105):mix(a.y,b.y,f),a:Math.atan2(b.x-a.x,b.z-a.z),speed:w.speed,dist:d,action:'walk',caption:'Heading to the '+titles[data.kind][1].toLowerCase(),loc:'Town Green',programme:'event',event:true}
 }
 function admit(){
  const s=clock()
  for(const seat of seats){
   if(seat.c||!seat.key||s<seat.at||s>HOUR-300)continue
   const c=guestKey.get(seat.key)
   if(!c||c.greenSlot!=null||!free(c))continue
   seat.c=c;const to=place(seat,s);seat.walk=reduced?null:walkOver(c,to);c.greenSlot=BASE+seat.i
  }
 }
 function finish(){
  for(const c of actors)if(c.greenSlot>=BASE)delete c.greenSlot
  seats=[];running=null;if(stage)stage.root.visible=false;stage=null;hooks.resume();say();card()
 }
 // Once a frame. True while an event has the Green.
 function step(time){
  if(!hooks||!data)return false
  if(!seen&&actors.length)seen=real||.001
  const s=clock(),open=s>=-DOORS&&s<HOUR&&actors.length>8&&!meeting
  if(running&&(!open||data.start!==running))finish()
  if(open&&!running&&data.acts)begin()
  if(real-quietClock>15){quietClock=real;say()}
  if(!running)return false
  if(real-checked>1){
   checked=real
   if(signature!==JSON.stringify([data.acts,data.crowd,actors.length])){const cast=company();if(cast)fill(cast,false)}
   admit()
  }
  // Someone who asked for less motion gets one still picture an act, changed with the act.
  stage.step(still()?hold(s):s,still()?.8:time)
  return true
 }
 const still=()=>paused||reduced
 const hold=s=>s<0?-30:data.kind==='talent'?s>=ENCORE?ENCORE+30:Math.floor(s/ACT)*ACT+40:data.kind==='dance'?Math.floor(s/60)*60+40:Math.floor(s/240)*240+100
 const now=()=>{const s=clock();return still()?hold(s):s}
 function place(seat,s){return plans[data.kind](seat,s)}
 function state(slot){
  const seat=seats[slot-BASE],s=now()
  if(!seat||!running)return {...world(0,lawn,16),action:'idle',loc:'Town Green'}
  if(seat.walk){const w=along(seat.walk);if(w)return w;seat.walk=null}
  return {loc:titles[data.kind][1],programme:'event',event:true,...place(seat,s)}
 }
 // Between two marks on foot, following corners.
 function stroll(points,f,length=null){
  const marks=[0];for(let i=1;i<points.length;i++)marks.push(marks[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]))
  const d=marks.at(-1)*Math.max(0,Math.min(.9999,f));let i=1;while(marks[i]<=d&&i<marks.length-1)i++
  const a=points[i-1],b=points[i],k=(d-marks[i-1])/Math.max(.001,marks[i]-marks[i-1])
  return {...world(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k),Math.atan2(b[0]-a[0],b[2]-a[2])),action:'walk',dist:d,speed:1.4}
 }
 const nameOf=a=>a&&guestKey.get(a.id)?.name
 // Benches in gentle curves, with an aisle down the middle.
 const rows=[[6.6,5],[8.35,5],[10.1,4],[11.85,4]],centreZ=-14.3
 const bench=(()=>{const out=[];for(const [r,n] of rows)for(let j=0;j<n*2;j++){const side=j%2?1:-1,a=side*(1.02+Math.floor(j/2)*.99)/r;out.push([r*sin(a),lawn,centreZ+r*cos(a),a+PI])}return out})()
 const mark=[0,deck,-13.35]
 // In front of their own row, down the middle aisle if they sit further back, then along the front.
 const wayOut=(x,z)=>{const r=Math.hypot(x,z-centreZ),a=Math.atan2(x,z-centreZ),k=x<0?-1:1,arc=(q,from,to)=>Array.from({length:5},(_,i)=>{const b=mix(from,to,i/4);return [q*sin(b),lawn,centreZ+q*cos(b)]}),end=k*.63;return r>7?[...arc(r-.95,a,k*.03),...arc(5.5,k*.04,end)]:arc(5.5,a,end)}
 const stairs=x=>[[x<0?-3.3:3.3,lawn,-10.45],[x<0?-3.1:3.1,deck,-11.95]]
 // A solo scene with its own prop, or one of the town's plain gestures.
 const sceneCue=(m,time,f)=>partsList[m]?{role:'personal',mode:m,partner:0,time,f,duo:false}:{role:m,time,f}
 function performing(act,v,span,onFloor=false){
  const [caption,,,modes,style]=actBook[act],list=modes?modes.split(' '):[],m=list[Math.floor(v/22)%Math.max(1,list.length)]
  const f=curve(v/.8)*curve((span-v)/.8)
  if(act==='ribbon')return {action:'flow',caption}
  if(act==='breaking'&&v%11>4.5)return {action:'idle',caption,step:'headspin',since:v%11-4.5}
  if(style==='ballet'||style==='sweep')return {action:'idle',caption,step:style,since:v}
  if(stageProps[act]&&!onFloor)return {action:'idle',caption,stage:act}
  if(!m)return {action:'dance',caption,dance:style||'Freestyle'}
  if(m==='read')return {action:'read',caption}
  return {action:'idle',caption,cue:sceneCue(m,v,f*({violin:1.5,fence:1.9,guitar:1.2,bass:1.2,perfume:1.3})[act]||f)}
 }
 const booth=()=>['dj','songs'].includes(seats[0]?.act?.act)
 const plans={
  talent(seat,s){
   const n=seats.lead,[x,y,z]=bench[seat.i%bench.length],sit={...world(x,y,z,bench[seat.i%bench.length][3]),action:'audience',seated:true}
   if(s<0)return {...sit,caption:'Waiting for the curtain',settling:true}
   const encore=s>=ENCORE,k=encore?-1:Math.floor(s/ACT)%n,v=encore?s-ENCORE:s%ACT
   if(seat.act&&(encore||seat.i===k)){
    const side=x<0?-1:1,prop=encore?null:stageProps[seat.act.act],[bx,bz]=(prop?.bow||(()=>[0,0]))(side)
    const spot=encore?[(seat.i-(n-1)/2)*min(.86,8.2/n),deck,-13.1+.35*(seat.i%2)]:[bx,deck,mark[2]+bz]
    const way=[[x,y,z],...wayOut(x,z),...stairs(x),spot],end=encore?100:ACT,on=9,off=9
    if(v<on)return {...stroll(way,v/on),caption:'Walking on stage',onStage:true}
    if(v>end-off)return {...stroll(way.toReversed(),(v-end+off)/off),caption:'Leaving the stage',onStage:true}
    const here={...world(...spot,0),onStage:true}
    if(encore)return {...here,action:v>20&&v<34||v>60&&v<70?'bow':'wave',caption:'Taking a bow'}
    if(v<11.5)return {...here,action:'wave',caption:'Saying hello'}
    if(v>83)return {...here,action:'bow',caption:'Taking a bow'}
    const w=performing(seat.act.act,v-11.5,71.5),go=w.step&&w.step!=='headspin'||w.action==='dance'||w.action==='flow'?1.5*sin((v-11.5)*.21)*curve((v-11.5)/3)*curve((83-v)/4):0
    if(w.stage){
     // Step over to the prop, use it, and step back for the bow.
     const [px,pz,turn,sits]=stageProps[w.stage].at,q=curve((v-11.5)/.9)*curve((83-v)/.9),there=q>.98
     return {...world(mix(spot[0],px,q),spot[1],mix(spot[2],mark[2]+pz,q),turn*q),onStage:true,...w,stage:there?w.stage:null,sits:there&&!!sits}
    }
    return {...world(spot[0]+go,spot[1],spot[2],0),onStage:true,...w}
   }
   const star=encore?null:seats[k]?.act
   if(encore)return {...sit,action:'cheer',seated:false,ovation:true,caption:'Cheering for everyone'}
   if(!star)return {...sit,caption:'Chatting before the next act',settling:true}
   return {...sit,action:v>82&&v<96||v>1&&v<7?'cheer':'audience',clap:v>82&&v<96||v>1&&v<7,sway:musical.has(star.act),caption:'Enjoying '+actBook[star.act][1]}
  },
  dance(seat,s){
   const dj=booth()?1:0,N=max(6,seats.length-dj),j=seat.i-dj
   if(dj&&!seat.i)return {...world(0,deck,-13.55,0),action:'idle',caption:s<0?'Setting up the records':actBook[seat.act.act][0],spin:true,onStage:true}
   const open=()=>{const r=1.04*Math.sqrt(j+.6),a=j*2.4+s*.012;return [r*sin(a),lawn+.05,floorAt+r*cos(a),a+PI]}
   if(s<0){const [x,y,z,a]=open();return {...world(x,y,z,a),action:j%3?'chat':'wave',caption:'Waiting for the first song'}}
   const lap=Math.floor(s/240),u=s%240,solos=seats.lead-dj
   const ring=()=>{const a=j/N*tau;return [4.75*sin(a),lawn+.05,floorAt+4.75*cos(a),a+PI]}
   const train=()=>{const a=-(s*.36-j*min(.2,5.6/N));return [4.1*sin(a),lawn+.05,floorAt+4.1*cos(a),a-PI/2]}
   const shape=u<60?0:u<180?1:2,go=[open,ring,train],since=shape===0?u:shape===1?u-60:u-180
   const p=go[shape]()
   const turn=solos?(lap*4+Math.floor((u-60)/30))%solos:-1,v=(u-60)%30
   if(shape===1&&turn>=0&&seat.act&&j===turn){
    const style=actBook[seat.act.act]
    if(v<2.5)return {...stroll([[p[0],p[1],p[2]],[0,p[1],floorAt]],v/2.5),caption:'Taking the floor'}
    if(v>27.5)return {...stroll([[0,p[1],floorAt],[p[0],p[1],p[2]]],(v-27.5)/2.5),caption:style[0]}
    const act=seat.act.act,w=act==='tango'?{action:'idle',cue:sceneCue('tango',v,1)}:performing(act,v-2.5,25,true)
    return {...world(0,lawn+.05,floorAt,(act==='breaking'?0:v*.5)),...w,caption:style[0],soloist:true}
   }
   if(since<4&&s>4){
    const q=go[(shape+2)%3](),far=Math.hypot(q[0]-p[0],q[2]-p[2])
    if(far>.4)return {...stroll([[q[0],q[1],q[2]],[p[0],p[1],p[2]]],curve(since/4)),caption:'Dancing at the party'}
   }
   if(shape===2)return {...world(...p),action:'walk',dist:s*.36*4.1,speed:1.45,conga:true,caption:'In the conga line'}
   const styles=['House dance','Freestyle','Salsa','Zouk','Freestyle'],mine=seat.act?.act==='tango'?'Tango':styles[Math.floor(chance(seat.key+data.start)*styles.length)]
   if(shape===1)return {...world(...p),action:'cheer',clap:true,groove:true,caption:'Clapping along'}
   return {...world(...p),action:'dance',dance:mine,caption:'Dancing at the party'}
  },
  salon(seat,s){
   const n=seats.lead,q=max(0,Math.floor(s/1200))%max(1,n),v=s<0?0:s%1200,talking=s>=0&&v<480
   const chair=chairOf(seat.i,n),[x,,z,a]=chair,star=seats[q]?.act
   const topic=star&&topicBook[star.theme]?.[0]
   if(s>=0&&seat.i===q&&seat.act){
    const board=[-1.35,lawn,boardAt+1.05],to=[[x,lawn,z],[x*.4,lawn,-5.6],board]
    if(v<8)return {...stroll(to,v/8),caption:'Getting up to speak'}
    if(v<472)return {...world(...board,.12),action:'idle',caption:'Talking about '+topic,lecture:true,cue:null}
    const visit=m=>{const [cx,cz]=tables[m];return [cx,lawn,cz-1.75]}
    const m=Math.floor((v-472)/240)%3,w=(v-472)%240
    if(v>1190)return {...stroll([visit(2),[x,lawn,z]],(v-1190)/10),caption:'Sitting down'}
    if(w<7)return {...stroll([m?visit(m-1):board,visit(m)],w/7),caption:'Joining a table'}
    return {...world(...visit(m),0),action:'chat',caption:'Talking about '+topic,table:m}
   }
   const sit={...world(x,lawn,z,a),seated:true,armchair:true,table:chair[4]}
   if(s<0)return {...sit,action:'audience',sips:true,settling:true,caption:'Waiting for the salon'}
   if(!star)return {...sit,action:'audience',sips:true,settling:true,caption:'Having tea'}
   if(talking)return {...sit,action:'audience',sips:true,caption:'Listening to a talk on '+topic}
   const turn=(Math.floor(v/6)+chair[4]*2)%5===chair[5]%5
   return {...sit,action:'audience',sips:!turn,speaks:turn,settling:true,caption:'Talking about '+topic}
  }
 }
 const floorAt=-1.4,boardAt=-9.1
 const tables=[[-5,-2.4],[0,.9],[5,-2.4]]
 // Seven armchairs to a table, open toward the speaker. The three speakers sit at
 // different tables, and the audience fills up around them.
 const chairSpots=(()=>{const list=[];for(let k=0;k<7;k++)for(const m of [0,1,2]){const a=(k-3)*.56+(m-1)*-.34,[cx,cz]=tables[m];list.push([cx+2.05*sin(a),lawn,cz+2.05*cos(a),a+PI,m,k])}return list.sort((p,q)=>Math.abs(p[5]-3)-Math.abs(q[5]-3)||p[4]-q[4])})()
 const chairOf=i=>chairSpots[i%chairSpots.length]

 // ---- How they move ----
 function pose_(c,a,t){
  const h=c.h,i=c.greenSlot-BASE,k=i*1.73,beat=t*4.2+i*.4
  if(a.action==='walk'){
   pose(h,t,'walk',a.x,a.y,a.z,a.a,...gaitStep(c,a,t))
   if(a.conga){
    h.obj.position.y+=.05*abs(sin(t*4.4+i*.3))
    for(let j=0;j<2;j++)reachArm(h.arms[j],V((2*j-1)*.2,.52,.58),V(j*2-1,-.4,-.2))
    h.upper.rotation.z=.13*sin(t*4.4+i*.3)
   }
   return
  }
  if(a.action==='flow'){enact(c,a,t);return}
  if(a.seated){
   pose(h,t+k,'sit',a.x,a.y+(a.armchair?.06:.0),a.z,a.a)
   if(a.sips&&!a.speaks)return
   h.cup.visible=false
   h.upper.rotation.set(.05,a.settling?.22*sin(t*.31+k):0,a.sway?.05*sin(t*2.1+i*.5):.012*sin(t+k))
   h.head.rotation.set(-.12+.03*sin(t*1.3+k),(a.settling?.5:.13)*sin(t*.37+k*1.9),a.sway?.05*sin(t*2.1+i*.5):0)
   hands(h,a,t,i,beat);return
  }
  pose(h,t+k,a.sits?'sit':({cheer:'idle',audience:'idle',idle:'idle'})[a.action]||a.action,a.x,a.y,a.z,a.a)
  if(a.stage){if(a.sits)h.cup.visible=false;stageProps[a.stage].hands(h,t,(j,x,y,z)=>reachArm(h.arms[j],V((2*j-1)*x,y,z),V(j*2-1,-.8,-.3)));return}
  if(a.step){
   // Ballet turns on one toe with the arms overhead, then holds a long line. The other
   // is a slow reach and fold that travels.
   const v=a.since,u=v%12,arm=(j,x,y,z)=>reachArm(h.arms[j],V((2*j-1)*x,y,z),V(j*2-1,-.2,-.4))
   if(a.step==='headspin'){
    // Kick up, spin on the head with the legs wide, and come back down.
    const up=curve(v/.7)*curve((6.5-v)/.7),turn=v*5.2*curve(v/1.2);h.obj.rotation.set(PI*up,h.obj.rotation.y+turn*up,0,'YXZ');h.obj.position.y+=2.12*h.obj.scale.y*up
    for(let j=0;j<2;j++){arm(j,mix(.4,.42,up),mix(.4,1.02,up),mix(.3,.2,up));h.legs[j].rotation.set(up*(j?.5:-.5)*sin(v*2),0,(j?1:-1)*.85*up);h.legs[j].parts.knee.rotation.x=up*(.3+.3*sin(v*3+j))}
    return
   }
   if(a.step==='ballet'){
    const spin=u<5?curve(u/5)*tau*3:0,up=curve(u/.8)*curve((5.4-u)/.8),line=curve((u-5.6)/1.2)*curve((11.6-u)/1.2)
    h.obj.rotation.y+=spin+line*.9;h.obj.position.y+=.1*up+.05*line
    for(let j=0;j<2;j++)arm(j,mix(.5,mix(.72,.12,up),1)*(1-.0*line)+line*(j?.12:.05),.42+.62*up+line*(j?.5:.12),.26-.1*up+line*(j?.3:-.2))
    h.legs[1].rotation.set(-.35*up+.95*line,0,.55*up);h.legs[1].parts.knee.rotation.x=1.5*up;h.upper.rotation.x=.38*line;h.head.rotation.x=-.3*line-.1*up
   }else{
    const s1=sin(v*1.15),c1=cos(v*1.15),low=max(0,sin(v*.58))
    h.obj.rotation.y+=1.1*sin(v*.5);h.obj.position.y-=.16*low
    arm(0,.3+.45*max(0,-s1),.45+.6*max(0,-s1)-.3*low,.3*c1+.1);arm(1,.3+.45*max(0,s1),.45+.6*max(0,s1)-.3*low,-.3*c1+.1)
    h.upper.rotation.set(.45*low,.3*c1,.34*s1);h.head.rotation.set(-.1,.3*c1,.2*s1)
    for(let j=0;j<2;j++){h.legs[j].rotation.set(-.5*low+(j?.4:-.4)*c1*.5,0,(j?1:-1)*(.12+.2*low));h.legs[j].parts.knee.rotation.x=.9*low}
   }
   return
  }
  if(a.lecture){
   const s=sin(t*.7),u=sin(t*2.1)
   reachArm(h.arms[0],V(-.42-.05*s,.5+.16*u*(s>0),.34),V(-1,-.8,-.3));reachArm(h.arms[1],V(.3+.08*s,.36+.1*sin(t*1.7),.42),V(1,-.8,-.3))
   h.upper.rotation.set(.04,.26*sin(t*.43),0);h.head.rotation.set(.04*u,.4*sin(t*.43),0);return
  }
  if(a.spin){
   reachArm(h.arms[0],V(-.27+.06*sin(t*3),.23,.52),V(-1,-.7,-.2))
   sin(t*.4)>.55?reachArm(h.arms[1],V(.36,1.02+.08*sin(t*8.4),.12),V(1,-.2,-.3)):reachArm(h.arms[1],V(.27+.05*sin(t*4.4),.23,.52),V(1,-.7,-.2))
   h.head.rotation.set(.2+.12*cos(t*8.4),.22*sin(t*.6),0);h.upper.rotation.set(.1,.1*sin(t*2.1),.05*sin(t*4.2));return
  }
  if(a.ovation){
   h.obj.position.y+=.12*max(0,sin(beat*1.2))
   if(i%3===0)for(let j=0;j<2;j++)reachArm(h.arms[j],V((2*j-1)*.34,1.02+.09*sin(beat*2+j),.1),V(j*2-1,-.1,-.3));else hands(h,{clap:true},t,i,beat)
   return
  }
  if(a.clap){hands(h,a,t,i,beat);if(a.groove){h.upper.rotation.z=.08*sin(beat);h.obj.position.y+=.04*abs(sin(beat))}}
 }
 function hands(h,a,t,i,beat){
  if(a.clap){const w=.055+.12*abs(sin(beat*2));for(let j=0;j<2;j++)reachArm(h.arms[j],V((2*j-1)*w,.47,.43),V(j*2-1,-.8,-.3));return}
  if(a.speaks){const u=sin(t*2.3+i);reachArm(h.arms[0],V(-.31,.34+.13*u,.4),V(-1,-.8,-.3));reachArm(h.arms[1],V(.33,.38-.12*u,.41),V(1,-.8,-.3));h.head.rotation.x=.07*sin(t*5+i);return}
  for(let j=0;j<2;j++)reachArm(h.arms[j],V((2*j-1)*.13,.05,.44),V(j*2-1,-.6,-.3))
 }

 // ---- The three stages ----
 const glowing=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 let softRound;const soft=(c,o)=>{if(!softRound){const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),f=g.createRadialGradient(64,64,6,64,64,64);f.addColorStop(0,'#fff');f.addColorStop(.55,'#8a8a8a');f.addColorStop(1,'#000');g.fillStyle=f;g.fillRect(0,0,128,128);softRound=texture(cv)}const m=glowing(c,o);m.map=softRound;return m}
 const wood='#7a4128',pine='#a8693c',gold='#ffbf52',velvet='#a3152e',deepRed='#7d0e26',cream='#fff0cf',ink='#23172f'
 // Still scenery is merged into one or two meshes, so a stage costs a handful of draws.
 function solid(root){const g=group(root);return {g,done(){batchFacade(g);for(const m of g.children){m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial}return g}}}
 function drape(p,c,dark,x,y,z,w,h,n,sway=.09){for(let i=0;i<n;i++){const u=x-w/2+w*(i+.5)/n;const f=tube(p,i%2?c:dark,u,y+h/2,z+(i%2?sway:0),w/n*.72,h,w/n*.6,7);f.scale.z=.8}}
 function picture(size=256,high=size){const cv=document.createElement('canvas');cv.width=size;cv.height=high;const tex=texture(cv);return {cv,g:cv.getContext('2d'),tex}}
 function emoji(pic,sign,paper,ring,chalk=false){
  const {cv,g,tex}=pic,w=cv.width,n=cv.height;g.clearRect(0,0,w,n);g.fillStyle=paper;g.fillRect(0,0,w,n)
  if(ring){g.strokeStyle=ring;g.lineWidth=n*.045;g.strokeRect(n*.06,n*.06,w-n*.12,n*.88)}
  g.font=n*(chalk?.5:.56)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(sign,chalk?w*.3:w/2,n*(chalk?.5:.54))
  if(chalk){g.strokeStyle='#e9f3e4';g.lineWidth=n*.022;g.lineCap='round';for(let i=0;i<4;i++){g.beginPath();for(let x=0;x<=20;x++){const u=w*(.56+(i===3?.2:.34)*x/20),y=n*(.27+.15*i)+Math.sin(x*1.9+i*2)*n*.012;x?g.lineTo(u,y):g.moveTo(u,y)}g.stroke()}}
  tex.needsUpdate=true
 }
 function sparkle(root,count,size=.09){
  const m=new T.InstancedMesh(new T.PlaneGeometry(size,size*1.5),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),count),o=new T.Object3D(),tints=['#ff5d73','#ffcf4d','#54d6c4','#7aa8ff','#ff9ad5','#fff3d0']
  for(let i=0;i<count;i++)m.setColorAt(i,new T.Color(tints[i%6]))
  m.frustumCulled=false;m.visible=false;root.add(m)
  // v is seconds since it went off. It bursts up from both sides, then flutters down.
  return (v,t,big=1)=>{
   m.visible=v>=0&&v<9;if(!m.visible)return
   for(let i=0;i<count;i++){const side=i%2?1:-1,a=chance('c'+i),b=chance('d'+i),up=v-.02*(i%11),x=side*5.1-side*(1.2+7*a)*(1-Math.exp(-1.5*max(0,up))),y=.9+(3.2+3.6*b)*big*(1-Math.exp(-2.6*max(0,up)))-max(0,up-.8)*(.52+.35*a)
    o.position.set(x+.25*sin(t*2+i),max(.02,y),-12.2+4.6*b*(1-Math.exp(-max(0,up)))+.2*cos(t+i));o.rotation.set(t*3+i,t*2.2+i*2,i);o.scale.setScalar(up<0||y<.06&&v>7?0:1);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
   m.instanceMatrix.needsUpdate=true
  }
 }
 function beam(root,x,z,c,r=.95,top=6.4){const g=group(root),m=new T.Mesh(new T.ConeGeometry(r,1,28,1,true),glowing(c,.16)),pool=new T.Mesh(new T.CircleGeometry(r*1.5,32),soft(c,.3));pool.rotation.x=-PI/2;g.add(m,pool)
  return (tx,ty,tz,power=1)=>{const from=V(x,top,z),to=V(tx,ty,tz),d=from.clone().sub(to);m.position.copy(to).addScaledVector(d,.5);m.scale.set(1,d.length(),1);m.quaternion.setFromUnitVectors(Y,d.normalize());pool.position.set(tx,ty+.03,tz);const lit=.35+.65*darkness;m.material.opacity=.15*power*lit;pool.material.opacity=.6*power*lit}}
 // Little signs that drift up from whoever is performing.
 function floaters(root,n=5){const pics=new Map(),list=Array.from({length:n},()=>{const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false}));s.visible=false;s.renderOrder=6;root.add(s);return s})
  const art=c=>{if(!pics.has(c)){const p=picture(64);p.g.font=(/[♪♫]/.test(c)?'bold 58px Georgia,':'46px ')+'"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';p.g.textAlign='center';p.g.textBaseline='middle';p.g.fillStyle='#fff3cf';p.g.fillText(c,32,35);p.tex.needsUpdate=true;pics.set(c,p.tex)}return pics.get(c)}
  return (signs,x,y,z,t)=>list.forEach((s,i)=>{const u=(t*.23+i/n)%1;s.visible=!!signs;if(!signs)return;const map=art(signs[(i+Math.floor(t*.23+i/n))%signs.length]);if(s.material.map!==map){s.material.map=map;s.material.needsUpdate=true}s.position.set(x+(i%2?1:-1)*(.45+.35*u)+.14*sin(t*2+i*2),y+.4+1.5*u,z);s.scale.setScalar(.42*(.6+.4*u));s.material.opacity=curve(u*6)*curve((1-u)*3)})}
 function build(kind){return ({talent:talentStage,dance:danceStage,salon:salonStage})[kind]()}

 // Props big enough to read from the back row. Each is built the first time its act
 // comes up: make() returns what moves it, hands() poses whoever is using it, and at is
 // where they stand. x is their left to right, y is up from the boards, z is toward the crowd.
 // The town's balls carry their size in their scale, so growing one means multiplying it.
 const grow=(m,x,y=x,z=x)=>{const b=m.userData.size??=m.scale.clone();m.scale.set(b.x*x,b.y*y,b.z*z)}
 const swing=(u,a=.15)=>curve(u/a)*curve((1-u)/a)
 const stageProps={
  piano:{bow:()=>[-1.35,.95],at:[-.95,0,PI/2,'sit'],make(g){
    const body='#1d1a26';box(g,body,.55,.62,.05,1.1,.3,1.35,.06);ball(g,body,1.15,.62,-.1,.62,.15,.62);box(g,'#fff8e6',-.12,.69,.05,.3,.05,1.2);box(g,body,-.2,.6,.05,.34,.1,1.3,.03);for(let j=0;j<9;j++)box(g,body,-.07,.73,-.5+j*.135,.17,.03,.05)
    const lid=groupRot(g,.65,.8,-.62,0);lid.rotation.x=-.85;box(lid,'#2c2738',.1,0,.62,1.5,.05,1.25,.04);box(g,gold,1.05,.62,.72,.5,.035,.02);for(const [x,z] of [[.1,.55],[.1,-.45],[1.35,-.05]])tube(g,gold,x,.24,z,.05,.48,.07,10)
    box(g,velvet,-.98,.27,.05,.5,.1,.75,.05);for(const q of [-1,1])tube(g,body,-.98,.12,.05+q*.28,.04,.24,.04,8);return ()=>{}},
   hands(h,t,arm){arm(0,.2+.13*sin(t*1.3),.2+.07*abs(sin(t*6.2)),.52);arm(1,.2+.13*sin(t*1.7+1),.2+.07*abs(cos(t*6.2)),.52);h.upper.rotation.set(.1+.07*sin(t*1.6),0,.05*sin(t*1.6));h.head.rotation.set(.1+.1*sin(t*3.2),.15*sin(t*.8),0)}},
  juggle:{at:[0,0,0],make(g){const m=['#ff4d5e','#ffd23e','#3fc6ff','#7ee06c','#ff8ad0'].map(q=>ball(g,hot(q,1.15),0,0,0,.125));return t=>m.forEach((b,i)=>{const u=(t*.62+i/5)%1,k=(Math.floor(t*.62+i/5)+i)%2?1:-1;b.position.set(k*mix(-.42,.42,u),1.05+6.4*u*(1-u),.45)})},
   hands(h,t,arm){for(let j=0;j<2;j++)arm(j,.4,.3+.12*sin(t*7.8+j*PI),.36);h.head.rotation.x=-.4+.04*sin(t*7.8)}},
  hoop:{at:[0,0,0],make(g){const hoop=ring(g,hot('#ff5db0',1.15),0,1.05,0,.82,.045,true),b=ring(g,hot('#ffd23e',1.15),0,1.9,0,.34,.035);return t=>{hoop.position.set(.13*sin(t*6),1.02+.05*sin(t*3),.13*cos(t*6));hoop.rotation.set(PI/2+.2*cos(t*6),.2*sin(t*6),0);b.position.set(.62,2.05,.05);b.rotation.set(0,t*9,.2)}},
   hands(h,t,arm){arm(0,.72,.75+.1*sin(t*3),0);arm(1,.55,1.05,.06);h.upper.rotation.set(.05*cos(t*6),0,.1*sin(t*6));h.obj.rotation.y+=.25*sin(t*3)}},
  clown:{at:[0,0,0],make(g){const list=['#ff4d5e','#ffd23e','#3fc6ff','#7ee06c','#c58bff'].map((q,i)=>{const n=group(g);ball(n,hot(q,.95),0,0,0,.27,.32,.27);line(n,'#fff5dc',[0,-.3,0],[-.55*sin(i*1.25)*.6,-1.35-.2*cos(i*1.25),0],.008);return n});return t=>list.forEach((n,i)=>n.position.set(-.62+.33*sin(i*1.25)+.05*sin(t*1.7+i),2.62+.26*cos(i*1.25)+.05*sin(t*2+i),.1*cos(i*2)))},
   hands(h,t,arm){arm(0,.5,.62+.04*sin(t*2),.25);arm(1,.55+.12*sin(t*7),.95,.15);h.upper.rotation.z=.2*sin(t*3.5);h.head.rotation.z=-.25*sin(t*3.5);h.obj.position.y+=.16*abs(sin(t*3.5))}},
  magic:{bow:k=>[k*1.2,-.5],at:[0,-.62,0],make(g){box(g,'#4b2b86',0,.42,.05,1.05,.84,.62,.05);box(g,gold,0,.83,.05,1.12,.05,.68,.02);for(let i=0;i<5;i++)ball(g,gold,-.4+i*.2,.42+.12*(i%2),.37,.045,.045,.02);tube(g,ink,0,1.02,.05,.27,.36,.24,22);tube(g,ink,0,1.19,.05,.4,.03,.4,26);tube(g,'#e23c50',0,.92,.05,.262,.07,.252,22)
    const r=group(g,0,.9,.05);ball(r,'#fffaf0',0,.12,0,.17,.2,.16);ball(r,'#fffaf0',0,.38,.02,.15);for(const q of [-1,1]){ball(r,'#fffaf0',q*.07,.62,0,.045,.17,.04).rotation.z=-q*.16;ball(r,'#ff9fb8',q*.07,.61,.03,.022,.11,.02).rotation.z=-q*.16;ball(r,ink,q*.06,.4,.145,.022)}ball(r,'#ff8aa8',0,.355,.165,.022)
    const sparks=Array.from({length:8},()=>geo(g,new T.OctahedronGeometry(.06),hot('#ffe27a',1.5),0,0,0));return t=>{const u=(t%8)/8,up=swing(Math.max(0,Math.min(1,(u-.3)/.6)),.12);r.position.y=.62+.62*up;r.rotation.y=.4*sin(t*4)*up;sparks.forEach((m,i)=>{const w=Math.max(0,Math.min(1,(u-.26)/.3)),a=i*.785;m.position.set(cos(a)*1.1*w,1.3+.6*w+.35*sin(a)*w,.15);m.scale.setScalar(sin(PI*w));m.rotation.y=t*4})}},
   hands(h,t,arm){const u=(t%8)/8,tap=swing(Math.min(1,u/.34),.25),show=curve((u-.36)/.08)*curve((.94-u)/.05);arm(1,.18+.5*show,.72+.12*tap*sin(t*14)+.35*show,.5-.3*show);arm(0,.34+.35*show,.5+.5*show,.3);h.head.rotation.x=.12-.2*show}},
  cook:{bow:k=>[k*1.5,-.5],at:[0,-.62,0],make(g){box(g,'#e9e2d2',0,.42,.05,1.7,.84,.62,.05);box(g,wood,0,.86,.05,1.8,.07,.72,.02);for(let i=0;i<5;i++)box(g,i%2?'#d6473f':'#fff8ea',-.68+i*.34,.42,.375,.34,.76,.015);tube(g,ink,0,.96,.05,.3,.07,.25,22);line(g,ink,[.28,.97,.05],[.68,1,.05],.03);for(const [x,q] of [[-.62,'#d6473f'],[-.5,'#7bb34b'],[-.66,'#f0a63c']])ball(g,q,x,.97,.05+.17*sin(x*31),.085)
    const cake=tube(g,'#f0c070',0,1.05,.05,.21,.04,.21,20),fire=[0,1,2].map(i=>ball(g,hot(i%2?'#ffd23e':'#ff7a2e',1.4),0,0,0,.09));return t=>{const u=(t%3.2)/3.2,f=Math.max(0,Math.min(1,(u-.3)/.45));cake.position.y=1.02+5.2*f*(1-f);cake.rotation.x=f*tau*2;fire.forEach((m,i)=>{m.position.set((i-1)*.15,1.03,.05);grow(m,.9,1.1+.9*abs(sin(t*9+i*2)),.9)})}},
   hands(h,t,arm){const u=(t%3.2)/3.2;arm(1,.42,.38+.22*swing(Math.max(0,Math.min(1,(u-.2)/.25)),.4),.5);arm(0,.45,.42+.12*sin(t*2),.4);h.head.rotation.x=.16-.5*swing(Math.max(0,Math.min(1,(u-.28)/.5)),.3)}},
  robot:{bow:()=>[-.75,.25],at:[-.75,0,.25],make(g){const r=group(g,.65,0,.1),b='#9fc4d4';const body=group(r,0,.62,0);box(body,b,0,0,0,.56,.56,.42,.08);box(body,ink,0,.05,.215,.36,.22,.02,.03);for(let i=0;i<3;i++)ball(body,hot(['#ff5d73','#ffcf4d','#54d6c4'][i],1.4),-.11+i*.11,.05,.235,.04);const head=group(body,0,.52,0);box(head,b,0,0,0,.44,.34,.36,.08);for(const q of [-1,1])ball(head,hot('#9ff6ff',1.5),q*.1,.02,.185,.06,.07,.02);line(head,ink,[0,.17,0],[0,.34,0],.015);const bulb=ball(head,hot('#ff5d73',1.5),0,.37,0,.055);const arms=[-1,1].map(q=>{const a=group(body,q*.33,.14,0);line(a,'#6d8f9e',[0,0,0],[q*.1,-.38,.04],.05);ball(a,ink,q*.1,-.42,.04,.08);return a});const feet=[-1,1].map(q=>box(r,ink,q*.16,.12,.03,.2,.24,.3,.05));return t=>{r.rotation.y=.5*sin(t*1.2);body.position.y=.64+.05*abs(sin(t*4));body.rotation.z=.12*sin(t*4);head.rotation.set(0,.6*sin(t*2),-.1*sin(t*4));arms[0].rotation.z=-1.4*max(0,sin(t*2));arms[1].rotation.z=1.4*max(0,-sin(t*2));feet.forEach((f,i)=>f.position.y=.12+.09*max(0,sin(t*4+i*PI)));grow(bulb,1+.4*sin(t*6))}},
   hands(h,t,arm){arm(0,.16,.38,.42);arm(1,.16+.04*sin(t*5),.4,.42);h.head.rotation.set(.1,.5+.1*sin(t),0)}},
  paper:{at:[0,0,0],make(g){const birds=Array.from({length:7},(_,i)=>{const b=group(g),q=['#ffffff','#ffd9e6','#cfeaff','#fff0b8'][i%4],w=[-1,1].map(k=>{const v=group(b),m=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:q,side:T.DoubleSide,roughness:.8,emissive:q,emissiveIntensity:.25}));m.geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,.16,0,0,-.14,k*.4,.02,-.05],3));m.geometry.computeVertexNormals();v.add(m);return v});const m=new T.Mesh(new T.ConeGeometry(.05,.42,4),w[0].children[0].material);m.rotation.x=PI/2;b.add(m);return {b,w}});return t=>birds.forEach(({b,w},i)=>{const a=t*(.75+.05*(i%3))+i*.9,r=.95+.45*(i%3)/2;b.position.set(r*sin(a),1.9+.24*(i%4)+.12*sin(t*2+i),.35+.5*r*cos(a));b.rotation.y=a+PI/2;w.forEach((x,k)=>x.rotation.z=(k?1:-1)*(.2+.65*sin(t*9+i)))})},
   hands(h,t,arm){arm(0,.42+.12*sin(t),.75+.15*sin(t*1.4),.3);arm(1,.42+.12*cos(t*1.1),.75+.15*cos(t*1.4),.3);h.head.rotation.set(-.3,.4*sin(t*.75),0)}},
  light:{at:[0,0,0],make(g){const o=Array.from({length:24},(_,i)=>ball(g,hot(['#ff5d8f','#ffd23e','#4fe0ff'][Math.floor(i/8)],1.7),0,0,0,.115*(1-(i%8)/9)));return t=>o.forEach((m,i)=>{const k=Math.floor(i/8),u=t*2.1-(i%8)*.075+k*2.094;m.position.set(1.15*sin(u),1.55+.6*sin(u*2+k),.55+.3*cos(u))})},
   hands(h,t,arm){const u=t*2.1;arm(0,.45+.15*sin(u),.62+.3*sin(u*2),.35);arm(1,.45+.15*cos(u),.62+.3*cos(u*2),.35);h.upper.rotation.y=.25*sin(u*.5)}},
  puppet:{bow:k=>[k*1.35,-.5],at:[0,-.62,0],make(g){box(g,'#2f6f9f',0,.55,.05,1.5,1.1,.5,.05);for(let i=0;i<4;i++)box(g,'#ffd66b',-.56+i*.375,.55,.305,.18,1.05,.015);box(g,gold,0,1.12,.05,1.62,.07,.58,.02);const two=[['#e23c50','#ffd23e'],['#3f9d92','#ff9ad5']].map(([q,w],i)=>{const n=group(g);ball(n,q,0,0,0,.15,.22,.13);ball(n,'#f1c7a0',0,.3,0,.15);ball(n,ink,-.055,.32,.135,.022);ball(n,ink,.055,.32,.135,.022);ball(n,'#e2584c',0,.27,.15,.03);const hat=new T.Mesh(new T.ConeGeometry(.13,.26,16),new T.MeshStandardMaterial({color:w,roughness:.7}));hat.position.y=.52;n.add(hat);for(const k of [-1,1])line(n,q,[k*.12,.08,0],[k*.29,.16,.05],.045);return n});return t=>two.forEach((n,i)=>{const up=.5+.5*sin(t*.9+i*1.8);n.position.set((i?.34:-.34)+.1*sin(t*2+i),.95+.42*curve(up*2),.05);n.rotation.set(.25*max(0,sin(t*5+i*2)),i?-.5:.5,.2*sin(t*4+i))})},
   hands(h,t,arm){for(let j=0;j<2;j++)arm(j,.3,.5+.1*sin(t*2+j),.42);h.head.rotation.set(.18,.35*sin(t*.9),0)}},
  paint:{bow:()=>[-.72,.5],at:[-.72,-.1,.5],make(g){const f=groupRot(g,.55,0,-.05,-.2);box(f,pine,0,1.25,0,1.34,1.24,.06,.02);box(f,cream,0,1.25,.035,1.22,1.12,.02);line(f,wood,[-.45,1,-.02],[-.6,0,.12],.035);line(f,wood,[.45,1,-.02],[.6,0,.12],.035);line(f,wood,[0,1.7,-.04],[0,0,-.5],.03)
    const d=[];const add=(q,x,y,w,h)=>{const m=ball(f,q,x,1.25+y,.05,w,h,.012);d.push(m)};add('#8fd0ee',-.2,.28,.34,.24);add('#a9def2',.25,.3,.32,.22);add('#ffd23e',.36,.3,.14,.14);add('#6fae6a',-.25,-.28,.36,.2);add('#8cc36f',.25,-.32,.34,.18);add('#5b8fc9',.02,-.12,.5,.08);add('#d6473f',-.25,-.02,.13,.13);add('#fff3d2',-.25,-.14,.09,.1);for(let i=0;i<6;i++)add(['#ff8ad0','#ffb03b','#ffffff'][i%3],-.45+i*.18,-.4+.05*(i%2),.045,.045);return (t,v)=>d.forEach((m,i)=>grow(m,Math.max(.001,curve((v-2-i*4.4)/3))))},
   hands(h,t,arm){arm(1,.42+.14*sin(t*2.3),.62+.2*sin(t*1.1),.42);arm(0,.32,.3,.34);h.head.rotation.set(-.05,.35+.1*sin(t*1.1),.05)}},
  improv:{at:[-.15,.5,0],make(g){for(const q of [-1,1])box(g,'#f0d9a4',.35+q*.46,1.05,-.5,.1,2.1,.14);box(g,'#f0d9a4',.35,2.13,-.5,1.06,.12,.14);const d=group(g,-.06,0,-.5);box(d,'#2f8f83',.41,1.03,0,.8,2.02,.06,.03);ball(d,gold,.72,1,.06,.05);return t=>{d.rotation.y=-1.7*swing((t%7)/7,.18)}},
   hands(h,t,arm){const u=t%6;arm(0,.5+.2*sin(t*2.2),.5+.4*(u<3),.35);arm(1,.5+.2*cos(t*1.9),.5+.4*(u>=3),.35);h.obj.rotation.y+=.7*sin(t*.9);h.upper.rotation.set(.12*sin(t*1.7),0,.12*sin(t*2.2));h.head.rotation.z=.15*sin(t*2.6)}},
  ribbon:{at:[0,0,0],make(g){const n=46,m=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#ff7ac4',side:T.DoubleSide,toneMapped:false})),pos=new Float32Array(n*6),ix=[];for(let i=0;i<n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);m.geometry.setAttribute('position',new T.BufferAttribute(pos,3));m.geometry.setIndex(ix);m.frustumCulled=false;g.add(m)
    return t=>{for(let i=0;i<n;i++){const u=t*2.3-i*.075,k=i/n,x=.75*cos(u)+.55*k*sin(t*.9),y=1.75+.62*sin(u)-.35*k+.12*sin(i*.55-t*5)*k,z=.5+.35*k*cos(u*.7),w=.085*(1-.5*k);pos.set([x,y+w,z,x+.03,y-w,z+.03],i*6)}m.geometry.attributes.position.needsUpdate=true}},
   hands(h,t,arm){const u=t*2.3;arm(1,.42+.3*cos(u),.85+.32*sin(u),.4);arm(0,.6,.5+.2*sin(u*.5),0);h.upper.rotation.set(0,.25*cos(u),.12*sin(u));h.obj.position.y+=.06*abs(sin(u*.5))}},
  tango:{at:[0,0,0],make(g){const beat=stageProps.tango.beat,r=group(g);ball(r,'#ff2f55',0,0,0,.15,.13,.15);for(let i=0;i<5;i++)ball(r,i%2?'#e3143c':'#ff5876',.1*cos(i*1.257),-.02,.1*sin(i*1.257),.085,.095,.085);line(r,'#4fae5a',[0,-.1,0],[.03,-.62,0],.02);ball(r,'#4fae5a',.1,-.34,0,.09,.035,.05);return t=>{const q=beat(t);r.position.set(.62,1.55+.45*q,.42);r.rotation.set(0,t,-.25)}},beat:t=>curve((sin(t*1.7)+.35)/.7),
   hands(h,t,arm){const q=stageProps.tango.beat(t);arm(1,.55,.72+.42*q,.4);arm(0,mix(.62,.02,q),mix(.55,.36,q),mix(.05,.34,q));h.upper.rotation.set(-.12*q,.45*(q-.5),.1);h.head.rotation.set(-.1,.9*(q-.5),0);h.legs[0].rotation.set(-.55*q,0,-.12);h.legs[0].parts.knee.rotation.x=.75*q}},
  cello:{at:[0,-.35,0,'sit'],make(g){box(g,wood,0,.27,-.42,.62,.1,.5,.05);for(const q of [-1,1])for(const e of [-1,1])tube(g,wood,q*.24,.12,-.42+e*.18,.035,.24,.03,8);const k=groupRot(g,.1,.14,.3,0);k.rotation.set(-.3,0,-.2);k.scale.setScalar(.8);const w='#b5561f';ball(k,w,0,.36,0,.31,.33,.12);ball(k,w,0,.76,0,.23,.25,.11);box(k,ink,0,1.2,.1,.06,.95,.05);box(k,ink,0,1.7,.08,.09,.18,.07);box(k,cream,0,.55,.135,.13,.03,.03);for(const q of [-1,1]){box(k,cream,q*.012,1.05,.135,.008,1.05,.008);box(k,ink,q*.13,.52,.115,.02,.2,.012)}line(k,ink,[0,.05,0],[0,-.13,0],.015)
    const b=group(g,0,.62,.5);line(b,wood,[-.62,0,0],[.62,0,0],.018);line(b,cream,[-.6,-.035,0],[.6,-.035,0],.012);return t=>{b.position.x=-.38-.26*sin(t*2.2);b.rotation.z=.14+.05*sin(t*1.1)}},
   hands(h,t,arm){arm(0,.52+.2*sin(t*2.2),.12,.6);arm(1,.12,.55+.13*sin(t*1.1),.42);h.upper.rotation.set(.08,0,.06*sin(t*2.2));h.head.rotation.set(.12,-.25,.1*sin(t*1.1))}},
  pottery:{bow:()=>[-1.25,.1],at:[0,-.45,0,'sit'],make(g){box(g,wood,0,.27,-.5,.62,.1,.5,.05);for(const q of [-1,1])tube(g,wood,q*.2,.12,-.5,.05,.24,.06,8);tube(g,'#4d6f8f',0,.2,.3,.3,.4,.4,20);tube(g,'#7fa6c4',0,.43,.3,.52,.1,.46,28);const disc=group(g,0,.5,.3);tube(disc,cream,0,0,0,.33,.035,.33,28);box(disc,ink,.24,.02,0,.08,.012,.03);const pot=group(disc,0,.02,0),q='#c8693c';geo(pot,new T.LatheGeometry([[0,0],[.13,0],[.2,.1],[.23,.22],[.19,.36],[.12,.44],[.15,.52],[.13,.52],[.1,.44],[0,.4]].map(v=>new T.Vector2(...v)),28),q,0,0,0);box(pot,'#8f4a2a',.21,.22,0,.04,.05,.05);
    for(const [x,z,k] of [[1.05,-.1,.8],[1.4,.2,.55],[.85,.35,.5]]){ball(g,['#3f9d92','#e8a54a','#8a6bc0'][Math.round(k*10)%3],x,.22*k,z,.26*k,.24*k,.26*k);tube(g,cream,x,.47*k,z,.14*k,.1*k,.1*k,16)}
    return (t,v)=>{disc.rotation.y=t*7;const f=curve(v/45);pot.scale.set(1.35-.35*f+.04*sin(t*2),.35+.75*f,1.35-.35*f+.04*sin(t*2))}},
   hands(h,t,arm){for(let j=0;j<2;j++)arm(j,.2+.03*sin(t*2),.05+.09*sin(t*.9),.6);h.upper.rotation.set(.22,0,.03*sin(t));h.head.rotation.set(.22,.05*sin(t),0)}},
  poetry:{bow:k=>[k*1.1,.1],at:[0,-.4,0],make(g){tube(g,wood,0,.45,.12,.07,.9,.1,12);tube(g,wood,0,.04,.12,.34,.08,.38,20);const b=groupRot(g,0,1,.1,0);b.rotation.x=-.62;box(b,wood,0,0,0,.86,.05,.6,.02);for(const q of [-1,1]){const l=box(b,'#fffaf0',q*.2,.05,0,.4,.035,.52);l.rotation.z=q*.1}b.rotation.x=.42;const leaf=Array.from({length:4},(_,i)=>box(g,'#fffaf0',0,0,0,.2,.006,.26));return t=>leaf.forEach((m,i)=>{const u=(t*.13+i/4)%1;m.position.set((i%2?1:-1)*(.35+.7*u),1.1+1.3*u+.1*sin(t*2+i),.2);m.rotation.set(t+i,t*.7,i);grow(m,Math.max(.001,curve(u*5)*curve((1-u)*4)))})},
   hands(h,t,arm){const r=.5+.5*sin(t*.8);arm(1,.35+.3*r,.45+.5*r,.4);arm(0,.25,.32,.45);h.upper.rotation.set(.05-.1*r,0,-.05*r);h.head.rotation.set(.18*(1-r)-.15*r,-.15*r,0)}},
  acting:{at:[0,.2,0],make(g){return ()=>{}},hands(h,t,arm){const r=.5+.5*sin(t*.8);arm(1,.32+.3*r,.45+.62*r,.42);arm(0,mix(.5,.08,r),mix(.3,.42,r),mix(.2,.33,r));h.obj.rotation.y+=.35*sin(t*.4);h.upper.rotation.set(-.1*r+.1*(1-r),0,-.08*r);h.head.rotation.set(-.28*r+.2*(1-r),-.2*r,0)}},
  conduct:{at:[0,0,0],make(g){box(g,wood,0,.02,0,1.1,.06,.9,.02);for(const q of [-1,1])line(g,gold,[q*.12,0,.62],[0,.95,.6],.02);const p=groupRot(g,0,1,.6,0);p.rotation.x=.9;box(p,'#3a2740',0,0,0,.6,.42,.03);box(p,'#fffaf0',0,.01,-.02,.5,.34,.01);return ()=>{}},
   hands(h,t,arm){const u=t*3.4;arm(1,.38+.24*sin(u),.75+.32*cos(u*2),.36);arm(0,.42+.18*sin(u+.4),.62+.2*cos(u),.34);h.upper.rotation.set(.06*sin(u),.12*sin(u*.5),0);h.head.rotation.x=.08*cos(u*2)}}
 }
 stageProps.reading=stageProps.poetry
 function talentStage(){
  const root=group(ground.base),fixed=solid(root),p=fixed.g,Z=greenPlan.deckZ,H=greenPlan.deckH
  drape(p,velvet,deepRed,0,H,Z-.55,7.5,3.5,26)
  box(p,gold,0,H+3.52,Z-.46,7.7,.12,.2)
  // Scalloped top, each swag hung between two gold knots.
  for(let j=0;j<7;j++){const x=(j-3)*1.07;ball(p,velvet,x,H+3.36,Z-.36,.56,.36,.13);ball(p,gold,x-.535,H+3.47,Z-.28,.1)}
  ball(p,gold,3.745,H+3.47,Z-.28,.1)
  for(const s of [-1,1]){tube(p,gold,s*3.98,H+1.8,Z-.4,.09,3.7,.09,10)}
  box(p,'#27406b',0,H+.035,-13.5,5.6,.02,2.5,.05);box(p,gold,0,H+.03,-13.5,5.85,.012,2.75,.05)
  for(const s of [-1,1])for(let j=0;j<3;j++)box(p,j%2?pine:wood,s*3.3,.17+H*(j+.5)/3-.08,-10.75-j*.42,1.3,H/3,.42)
  for(const [r,[,n]] of rows.entries())for(const side of [-1,1]){
   const tint=['#e4574c','#f0a63c','#2ba59a','#6c74cf'][r]
   for(let k=0;k<n;k++){const [x,,sz,a]=bench[rows.slice(0,r).reduce((v,q)=>v+q[1]*2,0)+k*2+(side>0?1:0)],g=groupRot(p,x,lawn-.05,sz,a);box(g,wood,0,.3,-.06,.99,.09,.5);ball(g,tint,0,.37,-.05,.38,.06,.24);box(g,pine,0,.38,-.4,.99,.72,.06);box(g,tint,0,.77,-.4,.99,.08,.09);if(k===0||k===n-1)for(const q of [-1,1])box(g,ink,q*.32,.14,-.06,.07,.28,.36)}
  }
  // A stand that shows a picture of the act.
  const stand=groupRot(p,-4.9,lawn,-10.2,.42);line(stand,wood,[-.45,0,.1],[-.12,2.3,-.1],.045);line(stand,wood,[.45,0,.1],[.12,2.3,-.1],.045);line(stand,wood,[0,0,-.7],[0,2.2,-.12],.04);box(stand,gold,0,1.5,0,1.5,1.5,.08,.05)
  fixed.done()
  const pic=picture(),card=groupRot(root,-4.9,lawn,-10.2,.42),face=geo(card,new T.PlaneGeometry(1.3,1.3),new T.MeshBasicMaterial({map:pic.tex,toneMapped:false}),0,1.5,.055);let shown=''
  // Bulbs chase each other around the frame.
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.085,8,6),new T.MeshBasicMaterial({toneMapped:false}),46),o=new T.Object3D(),warm=new T.Color('#ffd98a').multiplyScalar(1.6),dim=new T.Color('#a5662a')
  for(let i=0;i<46;i++){if(i<24)o.position.set(-3.95+7.9*i/23,H+3.72,Z-.3);else if(i<35)o.position.set(-4.1,H+.25+.31*(i-24),Z-.24);else o.position.set(4.1,H+.25+.31*(i-35),Z-.24);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix)}
  root.add(bulbs)
  const foot=group(root);for(let i=0;i<9;i++){const x=(i-4)*.86;ball(foot,hot('#ffe0a0',1.5),x,H+.07,-11.75-.055*x*x,.11,.09,.11)}
  batchFacade(foot)
  // The curtain: two halves that draw apart when the show starts and close at the end.
  const halves=[-1,1].map(s=>{const g=group(root,s*3.95,H,Z+.62),q=group(g);drape(q,'#c21d38',velvet,-s*1.95,0,0,3.9,3.38,12,.12);box(q,gold,-s*1.95,.09,.08,3.9,.12,.22);batchFacade(q);q.children.forEach(m=>{m.castShadow=true});return g})
  const props={},corner=groupRot(root,mark[0],mark[1],mark[2],0)
  const light=beam(root,-3.1,-12.4,'#ffe9b4',1.05,5.9),confetti=sparkle(root,150),notes=floaters(root)
  return {root,step(s,t){
   const n=max(1,seats.lead),encore=s>=ENCORE,k=encore?-1:Math.floor(max(0,s)/ACT)%n,v=s<0?-1:encore?s-ENCORE:s%ACT,star=s<0||encore?null:seats[k]?.act
   const shut=s<0?1:encore&&v>94?curve((v-94)/5):1-curve(s/4.5);for(const g of halves)g.scale.x=mix(.13,1,shut)
   const sign=s<0?'🎪':encore?'🌟':star?actBook[star.act][2]:'🫖';if(sign!==shown){shown=sign;emoji(pic,sign,'#fff4d8','#d6473f')}
   for(let i=0;i<46;i++)bulbs.setColorAt(i,(i+Math.floor(t*4))%3?warm:dim);bulbs.instanceColor.needsUpdate=true
   const who=star&&seats[k].c?.state,local=who?.onStage?toLocal(who):encore?[sin(t*.7)*3,H+.04,-13.1]:mark
   const up=encore||local[1]>H-.1;light(up?local[0]:0,H+.055,up?local[2]:mark[2],s<0?0:v<2&&!encore?v/2:1)
   const busy=star&&v>13&&v<82,want=star&&v>1.5&&v<97&&stageProps[star.act]?star.act:''
   if(want&&!props[want]){const g=group(corner),move=stageProps[want].make(g);g.traverse(m=>{if(m.isMesh)m.castShadow=!m.material.isMeshBasicMaterial});props[want]={g,move}}
   for(const [k,q] of Object.entries(props)){q.g.visible=k===want;if(k===want){const f=curve((v-1.5)/1.2)*curve((97-v)/1.2);q.g.scale.setScalar(Math.max(.001,f));q.move(t,Math.max(0,v-11.5))}}
   notes(busy?musical.has(star.act)?['♪','♫']:star.theme==='words'||star.theme==='theatre'?['💬','✨']:['✨']:null,local[0],H+1.5,local[2],t)
   confetti(encore?(v-10)%12:star?v-83:-1,t,encore?1.3:.75)
  }}
 }
 const toLocal=a=>{const {yaw}=greenPlan,dx=a.x-ground.x,dz=a.z-ground.z;return [dx*cos(yaw)-dz*sin(yaw),a.y-ground.y,dx*sin(yaw)+dz*cos(yaw)]}

 function danceStage(){
  const root=group(ground.base),fixed=solid(root),p=fixed.g,H=greenPlan.deckH,Z=greenPlan.deckZ
  tube(p,'#2b1c46',0,lawn-.05,floorAt,6.35,.1,6.45,48);tube(p,gold,0,lawn-.02,floorAt,6.2,.08,6.25,48);tube(p,'#1b1330',0,lawn,floorAt,6.05,.08,6.05,48)
  // The booth, records and speakers on the stage.
  box(p,'#2a1f52',0,H+.5,-12.9,2.9,1,.75,.06);box(p,gold,0,H+1.02,-12.9,3,.06,.85);for(const s of [-1,1]){tube(p,ink,s*.62,H+1.07,-12.92,.33,.03,.33,28);tube(p,s<0?'#ff5d73':'#54d6c4',s*.62,H+1.09,-12.92,.11,.02,.11,16)}box(p,'#d9dce8',0,H+1.08,-12.92,.36,.05,.5)
  for(const s of [-1,1])for(let j=0;j<3;j++){box(p,'#251a34',s*3.35,H+.45+j*.88,Z+.9,1.05,.86,.8,.05)}
  // A tall arch over the back of the floor carries the mirror ball.
  for(const s of [-1,1]){tube(p,'#3b2a57',s*6.9,3.1,floorAt-.8,.12,6.2,.12,10);tube(p,gold,s*6.9,.25,floorAt-.8,.34,.24,.26,14)}
  const arch=Array.from({length:13},(_,i)=>{const a=PI*i/12;return [-6.9*cos(a),6.15+1.15*sin(a),floorAt-.8]});path(p,'#3b2a57',arch,.11)
  line(p,'#c9cbe0',[0,7.25,floorAt-.8],[0,6.55,floorAt-.8],.025)
  fixed.done()
  const tiles=[];for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++)if(Math.hypot(x,z)<5.95)tiles.push([x,z])
  const lit=new T.InstancedMesh(new T.BoxGeometry(.9,.05,.9),new T.MeshBasicMaterial({toneMapped:false}),tiles.length),o=new T.Object3D(),tint=new T.Color()
  tiles.forEach(([x,z],i)=>{o.position.set(x*.95,lawn+.035,floorAt+z*.95);o.updateMatrix();lit.setMatrixAt(i,o.matrix);lit.setColorAt(i,tint.set('#20143a'))});root.add(lit)
  const facets=(()=>{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d'),tones=['#f6f8ff','#b9c6f2','#7f8fd6','#d8c4f4','#5b63a8','#ffe7c2','#8fd8ea'];for(let y=0;y<14;y++)for(let x=0;x<28;x++){g.fillStyle=tones[Math.floor(chance('m'+x+','+y)*7)];g.fillRect(x*256/28+.7,y*128/14+.7,256/28-1.4,128/14-1.4)}return texture(cv)})()
  const globe=group(root,0,5.85,floorAt-.8),mirror=new T.Mesh(new T.SphereGeometry(.82,28,18),new T.MeshBasicMaterial({map:facets,toneMapped:false}));globe.add(mirror)
  const glints=Array.from({length:9},(_,i)=>{const m=new T.Mesh(new T.PlaneGeometry(.62,.62),soft('#fff6d5',.95));m.rotation.z=.785;globe.add(m);return m})
  const cones=[-1,1].flatMap(s=>[0,1,2].map(j=>{const g=group(root,s*3.35,H+.45+j*.88,Z+1.32),c=tube(g,'#3f3157',0,0,0,.33,.06,.25,20);c.rotation.x=PI/2;const d=ball(g,hot(['#ff5d73','#ffcf4d','#54d6c4'][j],1.1),0,0,.05,.12,.12,.05);return g}))
  const bars=Array.from({length:12},(_,i)=>geo(root,new T.BoxGeometry(.16,1,.05),hot(['#ff5d73','#ff9a4d','#ffcf4d','#7be08c','#54d6c4','#7aa8ff'][i%6],1.25),(i-5.5)*.225,H+.1,-12.5))
  const spots=new T.InstancedMesh(new T.PlaneGeometry(.3,.3),glowing('#ffffff',.5),54);for(let i=0;i<54;i++)spots.setColorAt(i,tint.set(['#fff3cf','#bcd3ff','#ffc4e4'][i%3]));spots.frustumCulled=false;root.add(spots)
  const rays=['#ff4f8a','#ffcf4d','#4fd8ff','#a56bff'].map((c,i)=>beam(root,(i-1.5)*2.6,-14.4,c,.85,5.1)),confetti=sparkle(root,120),notes=floaters(root,4)
  return {root,step(s,t){
   const party=s>=0,beat=t*2,pulse=1-(beat%1),u=max(0,s)%240,shape=u<60?0:u<180?1:2
   tiles.forEach(([x,z],i)=>{const r=Math.hypot(x,z),w=shape===0?(((x+z+Math.floor(beat))%3+3)%3):shape===1?Math.floor(r-beat+400)%3:Math.floor((Math.atan2(x,z)+PI)*1.9+beat)%3
    const hue=((shape===1?r*.07:(x*.03+z*.05))+t*.03+w*.16+1)%1;tint.setHSL(hue,.78,party?(w===0?.3+.17*pulse:w===1?.21:.11):.12+.03*sin(t+i));lit.setColorAt(i,tint)});lit.instanceColor.needsUpdate=true
   globe.rotation.y=t*.5;glints.forEach((m,i)=>{const a=i*2.4,b=(i%3-1)*.6;m.position.set(.82*cos(b)*sin(a),.82*sin(b),.82*cos(b)*cos(a));m.quaternion.copy(globe.quaternion).invert().multiply(camera.quaternion);m.scale.setScalar(.25+.95*max(0,sin(t*2.3+i*2)))})
   for(let i=0;i<54;i++){const a=i*2.399+t*.24,r=1+6.6*Math.sqrt((i+.5)/54);o.position.set(r*sin(a),lawn+.075,floorAt+r*cos(a));o.rotation.set(-PI/2,0,a);o.scale.setScalar(.6+.5*sin(i*5));o.updateMatrix();spots.setMatrixAt(i,o.matrix)}spots.instanceMatrix.needsUpdate=true
   const thump=party?1+.12*pulse*pulse:1;for(const g of cones)g.scale.set(thump,thump,1)
   bars.forEach((b,i)=>{const h=party?.12+.72*abs(sin(t*3.1+i*1.7)*sin(t*1.3+i*.6)):.1;b.scale.y=h;b.position.y=H+.08+h/2})
   rays.forEach((r,i)=>r(4.6*sin(t*.5+i*1.6),lawn+.06,floorAt+3.4*cos(t*.37+i*2.1),party?.85:.25))
   notes(party&&booth()?['♪','♫']:null,0,H+1.6,-13.4,t)
   confetti(party&&shape===2&&u<190?u-180:-1,t,.9)
  }}
 }

 function salonStage(){
  const root=group(ground.base),fixed=solid(root),p=fixed.g
  const cloth=['#93384a','#2d5f73','#5a4a86'],trim=['#f3c877','#f0b56a','#f4c98c'],seatTint=[['#d9694f','#e8a54a'],['#3f9d92','#7cb566'],['#8a6bc0','#d97aa5']]
  tables.forEach(([x,z],m)=>{
   tube(p,trim[m],x,lawn-.035,z+.35,3.2,.045,3.2,44);tube(p,cloth[m],x,lawn-.02,z+.35,3.02,.05,3.02,44);const r=ring(p,trim[m],x,lawn+.012,z+.35,2.3,.05,true);r.scale.z=.25
   tube(p,pine,x,lawn+.5,z,.82,.07,.82,30);tube(p,wood,x,lawn+.25,z,.1,.5,.16,12);tube(p,wood,x,lawn+.03,z,.4,.06,.46,18)
   ball(p,cream,x-.12,lawn+.68,z+.05,.19,.15,.19);line(p,cream,[x+.02,lawn+.68,z+.05],[x+.24,lawn+.79,z+.05],.035,.02);ball(p,trim[m],x-.12,lawn+.85,z+.05,.05)
   for(let j=0;j<4;j++){const a=j*1.6+.7;tube(p,cream,x+.54*sin(a),lawn+.58,z+.54*cos(a),.07,.09,.09,12)}
   tube(p,'#f3d7a0',x+.32,lawn+.56,z-.3,.2,.03,.2,18);for(let j=0;j<4;j++)ball(p,'#c9793f',x+.32+.09*sin(j*1.6),lawn+.6,z-.3+.09*cos(j*1.6),.06,.04,.06)
  })
  for(const [x,,z,a,m,k] of chairSpots){const c=seatTint[m][k%2],g=groupRot(p,x,lawn,z,a);box(g,c,0,.21,-.05,.86,.3,.72,.09);ball(g,cream,0,.37,0,.3,.06,.27);box(g,c,0,.53,-.46,1,1.06,.2,.09);for(const s of [-1,1])box(g,c,s*.46,.4,-.06,.16,.36,.7,.07);for(const s of [-1,1])for(const q of [-1,1])tube(g,wood,s*.34,.04,q*.26-.05,.04,.1,.03,8)}
  // The speaker's corner: a chalkboard, a stack of books, and shelves behind.
  const back=group(p,0,lawn,boardAt);for(const s of [-1,1])line(back,wood,[s*1.2+.9,0,.12],[s*1.05+.9,2.75,-.08],.06);box(back,wood,.9,1.65,0,2.7,1.95,.1,.04);box(back,'#24473d',.9,1.65,.045,2.46,1.72,.04)
  for(const s of [-1,1]){const g=groupRot(p,s*4.7,lawn,boardAt+.2,-s*.32);box(g,wood,0,1.1,0,2,2.2,.42,.03);for(let r=0;r<4;r++){box(g,ink,0,.36+r*.52,.05,1.84,.44,.36);let u=-.86;for(let j=0;j<13;j++){const w=.09+.05*chance('b'+s+r+j),h=.27+.13*chance('h'+s+r+j);if(u+w>.88)break;box(g,['#d9694f','#3f9d92','#e8a54a','#8a6bc0','#f0e2c0','#3f6db5'][Math.floor(chance('t'+s+r+j)*6)],u+w/2,.16+r*.52+h/2,.2,w*.9,h,.2);u+=w}}ball(g,'#4d8a57',.55,2.38,0,.28,.22,.24);tube(g,'#b8643c',.55,2.24,0,.12,.16,.17,12)}
  for(const [x,z] of [[-8,-.4],[8,-.4],[-4.9,-6.1],[4.9,-6.1]]){tube(p,wood,x,lawn+.03,z,.28,.06,.3,16);tube(p,'#c99343',x,lawn+1.05,z,.035,2.05,.045,10);tube(p,hot('#ffdf9c',1.35),x,lawn+2.2,z,.52,.52,.3,20);tube(p,'#c2574a',x,lawn+1.93,z,.53,.06,.53,20)}
  fixed.done()
  const pools=[[-8,-.4],[8,-.4],[-4.9,-6.1],[4.9,-6.1],[-.4,boardAt+1.3]].map(([x,z],i)=>{const m=new T.Mesh(new T.CircleGeometry(i>3?3:2.6,32),soft('#ffb862',.2));m.rotation.x=-PI/2;m.position.set(x,lawn+.02,z);root.add(m);return m})
  const pic=picture(372,260),board=geo(root,new T.PlaneGeometry(2.46,1.72),new T.MeshBasicMaterial({map:pic.tex,toneMapped:false}),.9,lawn+1.65,boardAt+.075);let shown=''
  // Steam from the teapots, and ideas from whoever is speaking.
  const steam=tables.map(([x,z])=>Array.from({length:3},()=>{const m=new T.Mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:'#fff6e6',transparent:true,opacity:.3,depthWrite:false}));root.add(m);return {m,x:x+.24,z:z+.05}})).flat(),ideas=floaters(root,4)
  return {root,step(s,t){
   const n=max(1,seats.lead),q=Math.floor(max(0,s)/1200)%n,star=seats[q]?.act,v=max(0,s)%1200,sign=s<0||!star?'🫖':topicBook[star.theme]?.[1]||'💡'
   if(sign!==shown){shown=sign;emoji(pic,sign,'#24473d','',true)}
   steam.forEach(({m,x,z},i)=>{const u=(t*.35+i*.33)%1;m.position.set(x+.06*sin(t+i),lawn+.8+.7*u,z);m.scale.setScalar(.6+1.5*u);m.material.opacity=.3*curve(u*5)*(1-u)})
   pools.forEach((m,i)=>m.material.opacity=(.25+.5*darkness)*(1+.05*sin(t*2+i)))
   const who=star&&s>=0&&seats[q].c?.state,at=who?toLocal(who):null
   ideas(at&&v>10&&v<1185&&!seats[q].walk&&who.action!=='walk'?['💬']:null,at?.[0]||0,lawn+1.75,at?.[2]||0,t)
  }}
 }

 // ---- What the town says about it ----
 // The card of someone at the event: who is performing, or who they're with.
 function lines(c,cast,add){
  const a=c.state,seat=seats[c.greenSlot-BASE],s=now();if(!seat)return
  if(a.action==='walk'&&!a.conga||s<0)return
  const near=()=>seats.filter(q=>q.c&&q.c!==c&&q.c.state&&!q.c.state.onStage&&Math.hypot(q.c.state.x-a.x,q.c.state.z-a.z)<2.2).map(q=>q.c)
  if(data.kind==='talent'){
   if(a.onStage)return
   const star=s>=ENCORE?null:seats[Math.floor(s/ACT)%seats.lead]
   if(star?.act&&star.c&&star!==seat)add('Enjoying '+actBook[star.act.act][1]+' by',[star.c])
  }else if(data.kind==='dance'){
   if(a.spin)return
   const u=s%240,dj=booth()?1:0,solo=u>=60&&u<180?seats.find(q=>q.c?.state?.soloist):null
   if(solo&&solo!==seat)add('Cheering for',[solo.c]);else if(!a.soloist)add(a.conga?'In the conga line with':'Dancing with',near())
  }else{
   const q=Math.floor(s/1200)%seats.lead,star=seats[q],topic=star?.act&&topicBook[star.act.theme]?.[0]
   if(!topic||star===seat&&a.lecture)return
   if(s%1200<480&&star.c)add('Hearing about '+topic+' from',[star.c]);else add('Talking about '+topic+' with',seats.filter(p=>p!==seat&&p.c?.state?.table===a.table&&p.c.state.table!=null).map(p=>p.c))
  }
 }
 const hour=d=>d.toLocaleTimeString([],{hour:'numeric',...(d.getMinutes()?{minute:'2-digit'}:{})})
 // One small button while something is on. The Green's own card names it only on the day.
 function say(){
  if(!data)return
  if(!chip){
   chip=document.createElement('button');chip.id='eventChip';chip.type='button';chip.hidden=true
   const css=document.createElement('style');css.textContent='#eventChip{position:absolute;left:10px;top:54px;z-index:2;font-weight:650;border-radius:22px;background:#ffe0a0;color:#3a1d25;border:0;min-height:38px;padding:6px 13px;box-shadow:0 3px 14px #0006}#eventChip:hover{background:#ffeec6}#eventChip[hidden]{display:none}#stage.interior #eventChip{display:none}#nextEvent{display:block;margin:2px 0 0;font-size:13px;opacity:.85}#nextEvent{white-space:nowrap}#nextEvent:empty{display:none}@media(max-width:650px){#caption:has(#events:not([hidden]):not(.live):not(.concert)){flex-wrap:wrap;justify-content:center;row-gap:4px}#caption:has(#events:not([hidden]):not(.live):not(.concert)) #nextEvent{order:9;flex-basis:100%;margin:0;text-align:center}}@media(max-width:380px){#caption:has(#events:not([hidden])){column-gap:8px}#programme{max-width:34vw}}#events.live #programme,#events.live #shuffle{display:none}'
   document.head.append(css);$('stage').append(chip);chip.onclick=()=>{$('east').click()}
   const next=document.createElement('small');next.id='nextEvent';$('activities').after(next)
  }
  const [sign,name]=data?titles[data.kind]:['',''],close=on()&&picked?.id>=36&&picked?.id<=39
  chip.hidden=!on()||close;const text=sign+' '+name+(clock()<0?' '+hour(new Date(data.start)):'');if(on()&&chip.textContent!==text)chip.textContent=text
  const start=new Date(data.start)
  $('nextEvent').textContent=!on()&&clock()<0&&start.toDateString()===new Date(Date.now()+skew).toDateString()?sign+' '+name+' '+hour(start):''
 }
 const card=()=>$('events').classList.toggle('live',on())
 function frame(){
  const talent=data.kind==='talent',dance=data.kind==='dance'
  zoom(.5-(talent?innerWidth<=610?9:8.6:7.9)/61.5,.5+(talent?innerWidth<=610?14.7:15.4:dance?17.6:17.9)/41,innerWidth<=610?(talent?3.6:2.7):talent?1.95:dance?1.8:2.02)
 }
 return {on,step,state,pose:pose_,lines,frame,say,recast(){const cast=company();if(cast&&stage)fill(cast,true)},attach(base,h){const {u,d,h:y}=greenPlan,[x,z]=xy(u,d);ground={base,x,y,z};hooks=h;say()},
  // For checks: what is on and who is where.
  look:()=>({kind:data?.kind,s:clock(),on:on(),seats:seats.map(s=>({id:s.key,act:s.act?.act,here:!!s.c,walking:!!s.walk,action:s.c?.state?.action,caption:s.c?.state?.caption}))})}
})()
window.eventCards=()=>actors.filter(c=>c.state?.event).map(c=>{const d=document.createElement('div');d.innerHTML=activityCard(c);return [...d.children].map(e=>e.textContent.trim()).filter(Boolean).join(' // ')})
window.townEventNow=settle=>{if(settle)townEvents.recast();return townEvents.look()}
