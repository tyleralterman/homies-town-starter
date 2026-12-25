// Which moments may become a text, what the text says, and when it may go out.
// Pure rules: nothing here sends anything, stores anything or knows a phone number.
export const textKinds={
 gift:{label:'Someone leaves you a present',types:['gift'],on:true},
 message:{label:'Messages and notes at your door',types:['chat','doorNote'],on:true},
 talk:{label:'Someone says wassup',types:['wassup','talk'],on:true},
 intro:{label:'A friend introduces you to someone',types:['intro'],on:true},
 help:{label:'Someone asks for or offers help',types:['help'],on:true},
 prank:{label:'Someone pranks you',types:['prank'],on:true}
}
export const kindOf=type=>Object.keys(textKinds).find(k=>textKinds[k].types.includes(type))
export const cleanKinds=list=>Object.keys(textKinds).filter(k=>Array.isArray(list)&&list.includes(k))
export const limits={settle:3*60000,gap:60*60000,perDay:4,stale:36*3600000,from:9,to:21}
export const zoneOk=z=>{try{return typeof z==='string'&&z.length<64&&!!new Intl.DateTimeFormat('en-US',{timeZone:z})}catch{return false}}
const localHour=(now,zone)=>Number(new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(now))
export const quiet=(now,zone)=>{const h=localHour(now,zone);return h<limits.from||h>=limits.to}
// Names are typed by members, so they can't carry a link, a number or anything
// that turns a cheap one-part text into a costly one.
export function safeName(v){
 const name=String(v||'').normalize('NFD').replace(/\p{M}/gu,'').replace(/https?:\S*|www\.\S*|\S+\.\S{2,}/gi,' ').replace(/(?:\d[\s()+-]*){5,}/g,' ').replace(/[^A-Za-z0-9 '&-]/g,' ').replace(/\s+/g,' ').trim().slice(0,24).trim()
 return name||'A friend'
}
const one={
 gift:n=>n+' left you a present.',
 chat:n=>n+' sent you a message.',
 doorNote:n=>n+' left a note at your door.',
 talk:n=>n+' would like to talk.',
 intro:n=>n+' introduced you to someone.',
 help:(n,e)=>n+(e.variant==='ask'?' asked for your help.':' offered you some help.'),
 prank:n=>n+' played a prank on you.'
}
const some={gift:['a present','presents'],chat:['a message','messages'],doorNote:['a note','notes'],talk:['a talk request','talk requests'],intro:['an introduction','introductions'],help:['a neighbor who wrote about help','neighbors who wrote about help'],prank:['a prank','pranks']}
// Says who and what kind, never the words, the gift, or a phone number.
export function compose(events,nameOf,origin){
 // The carriers are reviewing these words, so a wassup goes out as “would like to talk” for now.
 events=events.map(e=>e.type==='wassup'?{...e,type:'talk'}:e)
 const senders=new Set(events.map(e=>e.from)),types=[...new Set(events.map(e=>e.type))]
 let say
 if(events.length===1)say=one[events[0].type](safeName(nameOf(events[0].from)),events[0])
 else if(types.length===1&&types[0]==='chat'&&senders.size===1)say=safeName(nameOf(events[0].from))+' sent you '+events.length+' messages.'
 else{
  const parts=types.slice(0,2).map(t=>{const n=events.filter(e=>e.type===t).length;return n===1?some[t][0]:n+' '+some[t][1]})
  if(types.length>2)parts.push('more')
  say='Waiting for you: '+(parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts.at(-1):parts[0])+'.'
 }
 return 'Homies Town: '+say+' '+origin+'/#inbox Reply STOP to stop texts.'
}
export const welcome='Homies Town: texts are on. Up to '+limits.perDay+' a day, never at night. Msg & data rates may apply. Reply HELP for help, STOP to stop.'
// Works from the town's own record, so a restart can't lose a text or send it twice.
// Returns nothing to do yet, or the moments to tell and how far the record was read.
export function dueText(state,member,t,now,active=0){
 const wanted=new Set((t.kinds||[]).flatMap(k=>textKinds[k]?.types||[]))
 const since=Math.max(t.through||0,t.at||0),live=id=>state.members.find(m=>m.id===id&&m.profile.name&&!m.disabled)
 const fresh=state.events.filter(e=>e.to===member.id&&e.from!==member.id&&e.at>since&&e.at<=now)
 if(!fresh.length)return
 const through=fresh.reduce((n,e)=>Math.max(n,e.at),0)
 // No text about a wassup that was already answered.
 const unmet=e=>{if(e.variant==='back')return true;const pair=state.pairs[[member.id,e.from].sort().join(':')];return pair?.waiting?!!pair.waiting[e.from]?.wassup:pair?.state==='pending'}
 const events=fresh.filter(e=>wanted.has(e.type)&&live(e.from)&&!member.blocked?.includes(e.from)
  &&e.at>Math.max(member.lastSeen||0,active)&&now-e.at<limits.stale
  &&(e.type!=='gift'||member.gift)&&(!['talk','wassup'].includes(e.type)||unmet(e)))
 if(!events.length)return {events,through}
 if(now-Math.min(...events.map(e=>e.at))<limits.settle)return
 if(quiet(now,t.zone))return
 const sent=(t.sent||[]).filter(at=>now-at<86400000)
 if(sent.length>=limits.perDay||now-Math.max(0,...sent)<limits.gap)return
 return {events,through}
}

// The alerts page. Everyone gets it once: newcomers as the last step of joining, everyone else on
// their next visit. Someone who chose nothing is asked one more time, after opening a present or
// a message, and then never again. What is already on is not asked about, and neither is a STOP.
export function alertsToOffer(m,phone){
 const t=phone?.texts,a=m.asked
 if(!t||t.on||t.stopped||!m.profile.name)return
 const when=!a?.first?'first':!a.yes&&!a.again?'again':''
 return when?{when}:undefined
}
// Totals only. Nothing here says who saw the page or what they chose.
export function countAlerts(state,m,b,phone,now=Date.now()){
 // The page says which time it is, so an old tab or a repeated answer can't use up the second one.
 const a=m.asked??={},when=b.when
 if(!['first','again'].includes(when)||when==='again'&&!a.first)return
 const total=(state.alertTotals??={})[when]??={seen:0,texts:0,none:0}
 if(b.op==='alertSeen'){if((a.saw??=[]).includes(when))return;a.saw.push(when);total.seen++;return}
 const texts=b.texts===true&&!!phone?.texts?.on
 a.yes||=texts
 if(a[when])return
 a[when]=now
 total[texts?'texts':'none']++
}
