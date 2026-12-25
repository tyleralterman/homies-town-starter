// People who belong to a place, such as a family at its farm. The server says who,
// for signed-in friends only: a place arrives with crew {person id: spot name}, and the
// place's own drawing says where each spot is and what goes on there. They spend most
// of their time there, stroll off round town now and then, and come back. Someone with
// several spots ('studio,dogs') is a frequent visitor instead: a shorter stay at the next
// spot each time, with longer spells of their own life in town between.
// While someone is there their plan says returnFrom, which the original already reads
// as "not free", so no circle, errand or walk counts on them.
const crewPlaces=new Map()
function settleCrew(spots){
 crewPlaces.clear()
 for(const c of actors)if(c.script?.plain)c.script=c.script.plain
 // The first fill draws the places twice. Only the last drawing is on the map.
 spotTicks=spotTicks.filter((x,i)=>!spotTicks.some((y,j)=>j>i&&y.id===x.id))
 for(const s of spots){
  const tick=spotTicks.find(x=>x.id===s.id)?.tick
  if(!tick?.spots)continue
  tick.label?.(s.boards)
  for(const [key,name] of Object.entries(s.crew||{})){
   const c=guestKey.get(key),marks=String(name).split(',').map(k=>tick.spots[k]).filter(Boolean)
   if(!c?.plan||!marks.length||c.h?.toddler)continue
   crewPlaces.set(key,s.id);c.script=crewScript(c,s,marks,tick)
  }
 }
}
function crewScript(c,place,marks,tick){
 const plain=c.script,point=o=>{const p=o.getWorldPosition(V());town.worldToLocal(p);return {x:p.x,y:p.y,z:p.z}}
 const far=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),roll=k=>storyRoll(c.privateKey+place.id+k)
 const visitor=marks.length>1
 let mark=marks[0],spot,yaw,out,mode='here',since=null,until=0,path=[],walked=0,last=null,trip=0,seen=0
 const survey=()=>{
  mark.updateWorldMatrix(true,false);spot=point(mark)
  const ahead=V(0,0,1).transformDirection(mark.matrixWorld);yaw=Math.atan2(ahead.x,ahead.z)
  out=(mark.userData.way||[]).map(o=>{o.updateWorldMatrix(true,false);return point(o)})
 }
 const street=p=>walkingMap.points.filter(q=>!q.place).reduce((u,v)=>far(v,p)<far(u,p)?v:u)
 // Home by the streets, then in past the furniture.
 const homeward=from=>{
  mark=marks[trip%marks.length];survey()
  const gate=out.at(-1)||spot,a=street(from),b=street(gate)
  path=[...(far(from,gate)<far(a,gate)?[]:[a,...walkingMap.route(a,b)]),...out.slice().reverse(),spot].map(p=>({x:p.x,y:p.y,z:p.z}))
  mode='back'
 }
 const stay=t=>{mode='here';since=t;until=t+(visitor?110+roll('stay'+trip)*70:(trip?240:90)+roll('stay'+trip)*300)}
 const script=t=>{
  if(!spot){survey();stay(t);last=null}
  const dt=Math.min(1,Math.max(0,t-seen));seen=t
  // A show or a game elsewhere took them. Walk home from wherever that left them.
  const was=c.state
  if(last&&was&&!was.visiting&&!was.greeting&&mode!=='away'&&far(was,last)>2.5){last={x:was.x,y:was.y,z:was.z};homeward(last)}
  if(mode==='here'&&t>until&&!reduced){mode='off';path=out.slice()}
  if(mode==='away'){
   if(t<until||c.plan.circle||c.plan.meeting||c.plan.outing){const s=plain(t);if(s)last={x:s.x,y:s.y,z:s.z};return s}
   homeward(last||spot)
  }
  if(mode!=='here'){
   const step={x:last.x,y:last.y,z:last.z};let left=dt*2.9,turn=last.a??yaw
   while(left>0&&path.length){
    const to=path[0],d=far(to,step)
    if(d<=left){left-=d;walked+=d;Object.assign(step,to);path.shift();continue}
    turn=Math.atan2(to.x-step.x,to.z-step.z);const f=left/d
    step.x+=(to.x-step.x)*f;step.z+=(to.z-step.z)*f;step.y+=(to.y-step.y)*f;walked+=left;left=0
   }
   last={...step,a:turn};c.plan.returnFrom={...step}
   if(path.length)return {...step,a:turn,speed:2.9,caption:'Walking',dist:walked,action:'walk',loc:mode==='off'?place.name:'to '+place.name}
   if(mode==='off'){mode='away';trip++;until=t+(visitor?120:70)+roll('trip'+trip)*60;return plain(t)}
   stay(t)
  }
  // At home: one thing for a while, then the next. Everyone waves when the bell rings.
  const bell=sceneVisit?.id===place.id&&t-sceneVisit.start<6&&!reduced,acts=mark.userData.acts,age=t-since,turnTo=Math.floor(age/22)
  const [role,caption]=acts[turnTo%acts.length]
  const state={...spot,a:yaw,loc:place.name,gathered:true,host:place.id}
  if(bell){state.action='wave';state.caption='Answering the dinner bell'}
  else if(partsList[role]){performPractice(state,role+'|'+caption,age%22)}
  else{state.action=role;state.caption=caption}
  if(mark.userData.bounce&&!reduced)state.y+=(bell?.62:.42)*Math.abs(sin(t*tick.bounce/2))
  last={x:spot.x,y:spot.y,z:spot.z,a:yaw};c.plan.returnFrom={x:spot.x,y:spot.y,z:spot.z}
  return state
 }
 script.plain=plain
 return script
}
