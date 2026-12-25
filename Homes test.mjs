// Every friend the owner knows keeps their home until they join, nobody's house ever moves, and
// newcomers get new land downstream. Made-up people only.
import {scenery} from './Group scenery.mjs'
import {groupBook} from './Group pilot.mjs'
import {enrol,change,newTown,snapshot,homeOf,landReach,townFull,style} from './Shared Town/town.mjs'
import {homePlots,farPlots,buildPlots,publicPlaces} from './Shared Town/places/index.mjs'
import assert from 'node:assert/strict'
const friendly={tags:['Music'],work:[],offers:[],communities:[],places:[],qualities:[]}
// 171 records like the real list: 167 can join, one is only drawn, three were taken off.
const records=(n=171)=>Array.from({length:n},(_,i)=>({id:'c'+i,sourceKey:'k'+i,order:String(i).padStart(3,'0'),name:'Friend '+i,style:style({}),friendly,...(i===20?{claim:false}:{}),...([5,90,170].includes(i)?{claim:false,off:true}:{})}))
const town=(cast=records())=>{const book=groupBook('https://trial.invalid',async()=>{}),t={book,s:newTown(false),cast};book.world=()=>t.s;t.draw=book.scenery=scenery(book,cast,'/nowhere');return t}
const viewer={profile:{name:'Someone'}},known=r=>!r.off&&r.claim!==false
const save=t=>{t.draw.keep(t.s);t.s=JSON.parse(JSON.stringify(t.s))}
const again=(t,m)=>t.s.members.find(p=>p.id===m.id)
const join=(t,r)=>{const m=enrol(t.s,t.book.addPhone(r),t.draw);save(t);return again(t,m)}
const finish=(t,m,name,r)=>{m=again(t,m);if(r)m.character=r.sourceKey;change(t.s,m,{op:'profile',profile:{name}},1,t.draw);save(t);return again(t,m)}
// Everyone's house, waiting or moved in, by name.
const houses=t=>new Map([...t.draw(t.s,viewer).map(p=>[p.name,p.plot]),...t.s.members.filter(m=>m.profile.name).map(m=>[m.profile.name,homeOf(m)]),...t.s.venues.map(v=>[v.name,v.plot])])
const sound=(t,before=new Map())=>{
 const now=houses(t),plots=[...now.values()];assert.equal(new Set(plots).size,plots.length,'two on one plot')
 for(const p of publicPlaces)assert(!plots.includes(p.plot),'a home on '+p.name)
 for(const [k,v] of before)assert.equal(now.get(k),v,k+' moved');return now
}
const refused=f=>{try{f()}catch(e){return e.status+' '+e.message}return 'let in'}

{// Newcomers first, more than the old valley could ever hold, then every friend, then all the rest.
 const t=town();let was=sound(t);assert.equal(was.size,168)
 const reach=[]
 for(let i=0;i<120;i++){const m=finish(t,join(t),'New '+i);assert(homeOf(m)===0||homeOf(m)>=218);was=sound(t,was);reach.push(t.s.reach)}
 assert.equal(was.get('New 0'),0,'the one empty home in the old valley goes first');assert.equal(was.get('New 1'),218);assert.equal(was.get('New 119'),336)
 assert.deepEqual(reach,[...reach].sort((a,b)=>a-b),'the land never shrinks')
 // Some choose their character while joining. Others are known by their number or email.
 for(const [k,r] of t.cast.filter(known).reverse().entries()){const m=join(t,k%2?r:undefined);was=sound(t,was);finish(t,m,r.name,k%2?undefined:r);was=sound(t,was)}
 assert.equal(t.s.reach,336,'friends moving in need no new land')
 for(let i=120;i<309;i++){finish(t,join(t),'New '+i);was=sound(t,was)}
 assert.equal(was.get('New 308'),farPlots.at(-1));assert.equal(refused(()=>join(t)),'409 '+townFull)
 // Everyone gets the same map, and so does a town that was closed and opened again.
 const t2=town();t2.s=JSON.parse(JSON.stringify(t.s));sound(t2,was)
 const a=snapshot(t.s,t.s.members[0],{scenery:t.draw}),b=snapshot(t.s,t.s.members[200],{scenery:t.draw}),at=v=>v.people.map(p=>[p.id,p.plot]);assert.deepEqual(at(a),at(b));assert.equal(a.land,525);assert.equal(b.land,525)
}
{// Sign-ins nobody finishes use no land, however many there are, and one can still be finished later.
 const t=town(),was=sound(t),first=join(t);for(let i=0;i<900;i++)enrol(t.s,t.book.addPhone(),t.draw)
 save(t);sound(t,was);assert.equal(t.s.reach,171+46);assert.equal(homeOf(finish(t,join(t),'Quick')),0)
 assert.equal(snapshot(t.s,again(t,first),{scenery:t.draw}).people.find(p=>p.id===first.id).plot,218,'someone still joining sees a home that is free')
 assert.equal(homeOf(finish(t,first,'Slow')),218);sound(t,was)
}
{// A town saved before any of this: people on low plots, some halfway, one place built. Then a random year.
 for(let seed=1;seed<=12;seed++){
  let x=seed;const roll=k=>{x=Math.imul(x^x>>>15,2246822519)+seed|0;return (x>>>0)%k}
  const t=town(),old=roll(29);t.book.world=()=>t.s
  for(let i=0;i<old;i++){const m=enrol(t.s,t.book.addPhone(),t.draw);delete m.unsettled;delete m.land;m.plot=homePlots[i];if(roll(3))Object.assign(m,{joined:1,updated:1}).profile.name='Early '+i}
  t.s.venues.push({id:'v',plot:buildPlots[25],owner:t.s.members[0]?.id,name:'Built'})
  let was=sound(t),left=t.cast.filter(known),k=0;const halfway=[]
  for(let step=0;step<240;step++){
   if(roll(2)&&left.length){const r=left.splice(roll(left.length),1)[0],by=roll(2),m=join(t,by?r:undefined);was=sound(t,was);finish(t,m,r.name,by?undefined:r)}
   else if(roll(6)===0){const m=t.s.members.find(m=>m.profile.name),plot=buildPlots[roll(26)];if(m)try{change(t.s,m,{op:'place',name:'Spot '+step,plot},1,t.draw);save(t)}catch(e){assert([400,409].includes(e.status||400),e.stack)}}
   else if(roll(4))finish(t,join(t),'New '+k++);else halfway.push(join(t))
   if(roll(9)===0&&halfway.length)finish(t,halfway.splice(roll(halfway.length),1)[0],'Late '+step)
   was=sound(t,was)
  }
  const numbers=t.s.members.map(m=>m.plot).filter(n=>n<218);assert.equal(numbers.length,t.s.members.length,'an older version knows every number')
  if(numbers.length<=190)assert.equal(new Set([...numbers,...t.s.venues.map(v=>v.plot)]).size,numbers.length+t.s.venues.length,'and no number twice')
 }
}
{// Friends added to the list later get homes too, and move nobody.
 const t=town();finish(t,join(t),'New');save(t);const was=sound(t),more=town(records(200));more.s=t.s;assert.equal(sound(more,was).size,was.size+29)
}
{// A place can't be built where a friend's home is being kept, or someone lives.
 const t=town(records(180));t.draw.keep(t.s);const m=finish(t,join(t),'Builder'),kept=houses(t).get('Friend 179');assert(buildPlots.includes(kept))
 assert(!snapshot(t.s,m,{scenery:t.draw}).plots.includes(kept));assert.match(refused(()=>change(t.s,m,{op:'place',name:'Here',plot:kept},1,t.draw)),/^409/)
}
console.log('PASS: friends keep their homes until they join; newcomers get new land; nobody’s house moves; unfinished sign-ins use no land; the same map for everyone and after a restart')
