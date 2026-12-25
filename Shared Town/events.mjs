// Live events on the Town Green: a dance party, a talent show and a salon every
// week, at set New York times. The server picks who takes part, once per event, and
// everyone's map plays the same evening from the same clock.
//
// Rules that hold everywhere in this file:
// - Someone performs only what their own profile says they do, read through
//   detailsOf in behaviors.mjs (which already leaves out health, religion, money,
//   children, dating and drugs). Work, skills and projects count for everything.
//   A plain interest counts only for things people do for fun, like singing or
//   juggling. Liking comedy never puts someone on stage telling jokes.
// - What members wrote only ever selects from the fixed lists below. None of their
//   words are sent on or shown, so an act or a topic can't say anything unexpected.
// - Children, residents marked quiet, and anyone taken off the town never perform or
//   sit in the audience. The "Let Claude invent activities" switch is only about
//   Claude: turning it off keeps nobody off the stage.
// - Turns are fair: whoever performed longest ago, or never, goes first.
// - Only finished members are sent who is taking part. Someone looking around
//   is sent nothing about events and sees the Green's ordinary shows.
// - Nobody is told, mailed or texted about any of this.
import {createHash} from 'node:crypto'
import {detailsOf,memoryStore} from './behaviors.mjs'

// Day of the week (0 is Sunday) and hour in New York. Each lasts an hour.
export const schedule=Object.freeze([
 {kind:'dance',day:5,hour:20},
 {kind:'talent',day:6,hour:20},
 {kind:'salon',day:0,hour:17}
])
export const hour=3600000,doors=10*60000
const zone=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const parts=at=>Object.fromEntries(zone.formatToParts(at).map(p=>[p.type,Number(p.value)]))
const shift=at=>{const p=parts(at);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(at/1000)*1000}
// A New York wall-clock time as a moment, through both clock changes.
export function newYork(year,month,day,h){
 const wall=Date.UTC(year,month-1,day,h),guess=wall-shift(wall)
 return wall-shift(guess)
}
// The first weekly event is after this day.
export const opening=newYork(2026,12,26,0)
// The event that is on, or the next one.
export function eventAt(now=Date.now()){
 const p=parts(now)
 let best=null
 for(let d=-1;d<=7;d++){
  const day=new Date(Date.UTC(p.year,p.month-1,p.day+d))
  for(const s of schedule)if(s.day===day.getUTCDay()){
   const start=newYork(day.getUTCFullYear(),day.getUTCMonth()+1,day.getUTCDate(),s.hour)
   if(start>=opening&&start+hour>now&&(!best||start<best.start))best={id:s.kind+'-'+day.toISOString().slice(0,10),kind:s.kind,start,end:start+hour}
  }
 }
 return best
}

// Acts: id, theme, what qualifies from work, skills and projects, and what
// qualifies from an interest ('' for nothing). The map draws each one by its id.
// Specific acts come first, so a cellist plays the cello before anything broader.
const same=true
const table=[
 ['violin','music',/violin|fiddle/,same],['cello','music',/\bcell(o|ist)\b/,same],['guitar','music',/guitar/,same],['bass','music',/\bbass(ist)?\b/,same],
 ['piano','music',/piano|pianist|keyboardist/,same],['drum','music',/\bdrum|percussion/,same],
 ['conduct','music',/choral|choir (direct|lead)|conductor/,null],['rap','music',/\brapp(er|ing)\b/,null],['sing','music',/\bsing(er|ing)?\b|vocalist|\bopera\b|songwrit|\bchoir\b/,same],
 ['tango','dance',/\btango\b/,same],['ballet','dance',/\bballet/,same],['breaking','dance',/\bbreaking\b|breakdanc|hip.?hop danc|street danc|house dance/,same],
 ['contemporary','dance',/contemporary dance|modern dance|choreograph|\bbutoh\b|dance improv/,same],['ribbon','dance',/flow arts|\bpoi\b|5 ?rhythms|five rhythms|ecstatic dance|ribbon/,same],
 ['juggle','circus',/juggl|\bcircus\b/,same],['hoop','circus',/hula|\bhoop|acrobat/,same],['clown','circus',/\bclown/,null],
 ['magic','circus',/stage magic|\bmagician|close-up magic|card tricks?|sleight of hand/,same],['puppet','theatre',/puppet/,same],
 ['comedy','theatre',/stand.?up|\bcomedian\b|\bcomedy\b/,null],['improv','theatre',/(?<!contact )\bimprov\b(?! danc)/,/improv (theat|comedy)/],
 ['acting','theatre',/\bactor\b|\bactress\b|\bacting\b/,/\bacting\b/],
 ['solo','theatre',/\bperformer\b|performance art/,null],
 ['poetry','words',/\bpoet|spoken word/,same],['story','words',/storytell/,same],['reading','words',/novelist|fiction writ|\bnovels?\b|short stor/,null],
 ['paint','art',/\bpaint(er|ing)?\b|illustrat|watercolo|\bdrawing\b/,same],['pottery','art',/potter|ceramic/,same],['paper','art',/origami|paper (art|fold)/,same],
 ['light','art',/light art|lighting design/,null],['perfume','art',/perfum|scent design/,null],
 ['film','film',/filmmak|film direct|documentar/,null],['robot','tech',/robot/,null],
 ['cook','food',/\bchef\b|\bcook|\bbak(er|ing)\b/,/\bcooking\b|\bbaking\b/],
 ['fence','movement',/\bfenc(er|ing)\b|sword/,same],['yoga','movement',/\byoga\b/,/\byoga\b/],['taichi','movement',/tai chi/,same],
 ['dance','dance',/\bdanc(e|er|ing)\b/,same]
]
export const acts=Object.freeze(table.map(r=>r[0]))
const themeOf=Object.fromEntries(table.map(r=>[r[0],r[1]]))
// Salon topics. Whoever leads one works on it or offers it. Whoever listens shares it.
const topicTable=[
 ['poetry',/\bpoet|spoken word/],['stories',/novelist|\bnovels?\b|fiction|storytell|playwright/],['books',/\bwrit(er|ing)\b|\bbooks?\b|literature|\breading\b|essay/],
 ['film',/filmmak|film direct|documentar|\bfilms?\b|cinema/],['music',/music|musician|songwrit|\bsing(er|ing)\b|composer/],['dance',/\bdanc|choreograph/],['theatre',/theat(er|re)|\bacting\b|playwright/],
 ['art',/\bart(s|ist|ists)?\b|\bpaint|illustrat|sculpt/],['design',/\bdesign(er)?\b|typograph/],['buildings',/architect|urban plan|\bcities\b/],['photographs',/photograph/],
 ['robots',/robot/],['ai',/\bai\b|machine learning|artificial intelligence|alignment/],['software',/software|programm|coding|open source|developer/],
 ['ocean',/\bocean|marine|sailing/],['climate',/climate|sustainab|solar|carbon/],['wildlife',/ecolog|biolog|birding|\bbirds\b|animals/],['stars',/astronom|astrophys|\bspace\b|\bstars\b/],['science',/\bscien|physic|chemis|neurosci/],
 ['philosophy',/philosoph|\bethics\b/],['history',/histor|archaeolog|anthropolog/],['language',/linguist|translat|\blanguages?\b/],['futures',/futur|science fiction|speculative/],['teaching',/\bteach|educat|professor|curriculum/],
 ['games',/\bgames?\b|game design/],['food',/\bchef\b|\bcook|\bfood\b|\bbak(er|ing)\b/],['gardens',/garden|farming|botan|\bplants\b/],['craft',/\bcrafts?\b|woodwork|potter|ceramic|textile|knitting|sewing/],
 ['gathering',/community|hosting|event (plan|produc)|gathering|neighbo/],['travel',/travel|hiking|\bwalking\b/],['making',/\bmaker\b|engineer|startup|founder|invent/]
]
export const topics=Object.freeze(topicTable.map(r=>r[0]))
const interests={
 music:/music|\bsing|guitar|piano|violin|cello|\bdrum|\bbass\b|concert|\bdj\b|songwrit|choir/,dance:/\bdanc|tango|ballet|choreograph|movement|5 ?rhythms|\bsalsa\b|zouk/,
 circus:/circus|juggl|clown|flow arts|magic(ian)?\b|\bplay\b|\bfun\b/,theatre:/theat|\bacting\b|\bactor|improv|comedy|puppet|perform/,words:/poet|writ|book|stor(y|ies)|literature|novel|fiction|spoken word/,
 art:/\barts?\b|artist|paint|illustrat|drawing|\bcraft|design|potter|ceramic|photograph/,film:/film|cinema|movies|video/,tech:/robot|engineer|software|coding|technolog|programm|\bai\b/,food:/cook|\bfood\b|\bbak(er|ing)|\bchef\b|supper|potluck/,
 movement:/yoga|movement|tai chi|fencing|martial|climbing|running|\bdanc/,party:/part(y|ies)|hosting|gathering|event|community|festival/
}
const doing=new Set(['work','skill','project'])
export function talents(profile){
 if(!performs(profile))return []
 const list=detailsOf(profile),out=[]
 for(const [id,,strong,soft] of table){
  const work=list.some(d=>doing.has(d.kind)&&strong.test(d.text.toLowerCase()))
  const like=soft===same?strong:soft
  if(work||like&&list.some(d=>d.kind==='interest'&&like.test(d.text.toLowerCase())))out.push({act:id,theme:themeOf[id],real:work})
 }
 return out
}
const says=(profile,test,only)=>detailsOf(profile).some(d=>(doing.has(d.kind)||!only&&d.kind==='interest')&&test.test(d.text.toLowerCase()))
export const leads=profile=>performs(profile)?topicTable.filter(([,re])=>says(profile,re,true)).map(r=>r[0]):[]
export const enjoys=profile=>performs(profile)?Object.keys(interests).filter(k=>says(profile,interests[k])):[]
const spins=/\bdj\b|music produc|electronic music|sound design/
// Children, residents marked quiet and people who are off the town stay out of everything here.
export function performs(p){return !!p&&typeof p.id==='string'&&!!p.name&&p.fixed!==true&&p.child!==true&&p.quiet!==true&&!p.off&&!p.out&&!p.disabled}

const roll=s=>createHash('sha256').update(s).digest().readUInt32BE(0)/4294967296
export const sizes=Object.freeze({acts:12,crowd:24,dancers:22,solos:8,tables:16})
// One evening's cast. The same people and the same history always give the same answer.
export function lineup(event,people,last={}){
 const cast=people.filter(performs).map(p=>({id:p.id,p,turn:last[p.id]||0,luck:roll(event.id+' '+p.id)})).sort((a,b)=>a.turn-b.turn||a.luck-b.luck)
 const used=new Set(),chosen=[]
 if(event.kind==='talent'){
  const pool=cast.map(c=>({...c,can:talents(c.p)})).filter(c=>c.can.length)
  const acted={},themed={}
  // Fairness first, then variety: from the people who have waited longest, take
  // whoever brings an act or a theme the evening hasn't had yet.
  while(chosen.length<sizes.acts&&pool.length){
   const wait=pool[Math.min(pool.length-1,sizes.acts*2-1)].turn
   let best=null
   for(const [i,c] of pool.entries()){
    if(c.turn>wait)break
    c.can.forEach((t,j)=>{
     if((acted[t.act]||0)>=2)return
     const cost=(acted[t.act]||0)*8+(themed[t.theme]||0)*2.2+(t.real?0:1.4)+j*.5+i*.16+(t.act==='dance'?1:0)
     if(!best||cost<best.cost)best={cost,i,c,t}
    })
   }
   if(!best)break
   pool.splice(best.i,1);used.add(best.c.id);acted[best.t.act]=(acted[best.t.act]||0)+1;themed[best.t.theme]=(themed[best.t.theme]||0)+1
   chosen.push({id:best.c.id,act:best.t.act,theme:best.t.theme})
  }
  // Two similar acts never follow each other when there is a choice.
  const order=[]
  while(chosen.length){const prev=order.at(-1)?.theme,i=Math.max(0,chosen.findIndex(c=>c.theme!==prev));order.push(...chosen.splice(i,1))}
  chosen.push(...order)
 }
 if(event.kind==='dance'){
  const dj=cast.find(c=>says(c.p,spins,true))
  if(dj){used.add(dj.id);chosen.push({id:dj.id,act:'dj',theme:'music'})}
  else{const host=cast.find(c=>enjoys(c.p).includes('music')&&!talents(c.p).some(t=>t.theme==='dance'));if(host){used.add(host.id);chosen.push({id:host.id,act:'songs',theme:'music'})}}
  const booth=chosen.length,styles=cast.filter(c=>!used.has(c.id)).map(c=>({...c,can:talents(c.p).filter(t=>t.theme==='dance')})).filter(c=>c.can.length)
  const acted={}
  while(chosen.length<sizes.solos+booth&&styles.length){
   let best=null
   for(const [i,c] of styles.slice(0,sizes.solos*2).entries())for(const t of c.can){const cost=(acted[t.act]||0)*2+i*.2+(t.act==='dance'?.6:0);if(!best||cost<best.cost)best={cost,i,c,t}}
   styles.splice(best.i,1);used.add(best.c.id);acted[best.t.act]=(acted[best.t.act]||0)+1;chosen.push({id:best.c.id,act:best.t.act,theme:'dance'})
  }
 }
 if(event.kind==='salon'){
  const taken=new Set()
  for(const c of cast){
   if(chosen.length===3)break
   // A topic nobody else could sit down for would be a lonely one.
   const mine=leads(c.p).filter(t=>!taken.has(t)&&people.filter(q=>q.id!==c.id&&performs(q)&&says(q,topicTable.find(r=>r[0]===t)[1])).length>=3)
   if(!mine.length)continue
   taken.add(mine[0]);used.add(c.id);chosen.push({id:c.id,act:'talk',theme:mine[0]})
  }
 }
 if(!chosen.length)return null
 // The audience: people whose own interests fit what is on, best fit first.
 const wants=event.kind==='dance'?['dance','music','party']:[...new Set(chosen.map(c=>c.theme))]
 const fits=c=>event.kind==='salon'?wants.filter(t=>says(c.p,topicTable.find(r=>r[0]===t)[1])):enjoys(c.p).filter(t=>wants.includes(t))
 const size=event.kind==='talent'?sizes.crowd:event.kind==='dance'?sizes.dancers-chosen.length:sizes.tables
 const crowd=cast.filter(c=>!used.has(c.id)).map(c=>({id:c.id,likes:fits(c),luck:roll('seat '+event.id+c.id)})).filter(c=>c.likes.length)
  .sort((a,b)=>Math.min(3,b.likes.length)-Math.min(3,a.likes.length)||a.luck-b.luck).slice(0,Math.max(0,size)).map(({id,likes})=>({id,likes}))
 return {acts:chosen,crowd}
}

// Keeps the evening's cast the same for everyone who looks, and through a restart,
// and remembers who has had a turn. `store` is a small file of ids and times.
export function eventDesk({store=memoryStore(),now=Date.now}={}){
 const book=store.read()
 let fresh=null
 book.last=book.last&&typeof book.last==='object'?book.last:{}
 const stillTrue=(e,a,p)=>!!p&&performs(p)&&(e.kind==='salon'?leads(p).includes(a.theme):a.act==='dj'?says(p,spins,true):a.act==='songs'?enjoys(p).includes('music'):talents(p).some(t=>t.act===a.act))
 function plan(event,people){
  // A saved cast that can't be read is picked again.
  const ok=l=>Array.isArray(l)&&l.every(x=>x&&typeof x.id==='string')
  if(book.now?.id===event.id&&ok(book.now.acts)&&ok(book.now.crowd))return book.now
  const made=lineup(event,people,book.last)
  if(!made)return null
  book.now={id:event.id,...made}
  for(const a of made.acts)book.last[a.id]=event.start
  // Turns from long ago no longer matter, and ids of people who left go with them.
  for(const [id,at] of Object.entries(book.last))if(at<event.start-400*86400000)delete book.last[id]
  // A full disk only costs the record of whose turn it was.
  try{store.write(book)}catch(e){console.error('The event could not be saved: '+(e.code||'unknown'))}
  return book.now
 }
 // What is on, for a finished member. `people` runs only when an event is close.
 function forMember(people){
  const at=now(),event=eventAt(at),out={kind:event.kind,start:event.start,end:event.end,now:at}
  if(at<event.start-doors)return out
  // Many people watching at once share one look at the town, a few seconds old at most.
  if(!fresh||at-fresh.at>8000||at<fresh.at)fresh={at,list:new Map(people().map(p=>[p.id,p]))}
  const {list}=fresh,made=plan(event,[...list.values()])
  if(!made)return out
  // Someone who joined, left, or changed their profile since is checked again now.
  const cast=made.acts.filter(a=>stillTrue(event,a,list.get(a.id)))
  if(!cast.length)return out
  return {...out,id:event.id,acts:made.acts.map(a=>cast.includes(a)?a:null),crowd:made.crowd.filter(c=>performs(list.get(c.id))).map(({id})=>({id}))}
 }
 return {forMember}
}
