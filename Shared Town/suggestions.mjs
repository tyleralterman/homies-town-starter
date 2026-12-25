// People each member might like to meet, with the reason. 
// No AI and no cost: it compares words when a page loads,
// so a suggestion changes as soon as a profile does.
//
// Privacy: suggestPeople() is only ever given the finished view that member is
// already allowed to see, so it can't use or hint at anything else. It reads the
// fields named in this file and nothing more. How the owner knows people, places,
// relationship status, Open to dates and housemates are left alone. Love counts
// only when both people chose it, and never on its own.
import {norm,subjects,isWider,about,barred,delicate,plain,mentioned,withoutNames} from './common-ground.mjs'
const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.trim()):[]
const telling=n=>subjects.get(n)?.telling||3
// Sentences in which people say what they're after.
const asking=/\b(?:looking for|searching for|seeking|need|needs|want|wants|would love|i'd love|hoping|wish|help (?:me )?with|learn|find|join me|ask me for|collaborators?)\b/
// "I don't dance" is not an interest in dance, and "protect artists from AI" isn't one in AI.
const denies=/\b(?:not|no|never|don't|doesn't|didn't|isn't|won't|can't|cannot|hate|without|stop|stopped|quit|leave|leaving|left|less|fewer|avoid|escape|against|protect|fear|afraid|tired of|instead of|used to)\b/
// What someone did once, or studied, isn't what they're into now.
const before=/\b(?:studied|former|formerly|previously|once|was|were|degree|ph\.?d|bfa|mfa|master's|trained|background|postdoc|until (?:19|20)\d\d|retired|early (?:engineer|involve\w*)|earlier)\b/
// Lines about loss, health or family never become a reason to say hello.
const tender=/\b(?:late (?:father|mother|dad|mum|mom|brother|sister|husband|wife|partner|friend|son|daughter)|died|death|dying|grief|griev\w+|mourn\w*|funeral|memor(?:y|ial) of|surgery|cancer|illness|ill|sick\w*|hospital|disab\w+|diagnos\w+|depress\w+|anxi\w+|trauma\w*|therap\w+|recover\w*|rehab|sober\w*|addict\w*|divorc\w+|breakup|ex|abuse\w*|pregnan\w*|fertility|baby|babies|debt|lonel\w+|heal(?:ing)?|aisle|prisons?|correctional|tuberculosis)\b/
const split=v=>typeof v==='string'?v.split(/[.!?;\n]+(?=\s|$)|\n+/).map(s=>s.trim()).filter(Boolean):[]
const clauses=v=>split(v).filter(s=>!denies.test(norm(s))&&!tender.test(norm(s)))
function mentions(lines,old=()=>false){
 const out=new Map()
 for(const s of lines)for(const [n,w] of mentioned(withoutNames(s)))if(!out.has(n)&&!old(s,n))out.set(n,w)
 return out
}
// Everything the comparison may know about one person. Each subject keeps where it came
// from: how is into (an interest), good (an offer), work or says (their own sentences).
function read(p){
 // A tag someone typed as a sentence can't be dropped into one of ours.
 const short=t=>t.trim().split(/\s+/).length<=4&&!denies.test(norm(t))&&!/^i\b/i.test(t.trim())&&!barred(t)
 const uniq=a=>[...new Map(a.filter(short).map(t=>[norm(t),t.trim()])).values()]
 // Belief, politics and money count only when the person has joined and wrote it as an interest.
 const tags=uniq([...list(p.tags),...list(p.spirit)].filter(t=>!delicate(t)||!p.local&&list(p.tags).includes(t)))
 const offers=uniq(list(p.offers)).filter(t=>!delicate(t)),work=uniq(list(p.work)).filter(t=>!delicate(t))
 const known=new Map(),add=(n,word,how)=>{if(!known.has(n))known.set(n,[]);known.get(n).push({n,word,how})}
 for(const t of tags)for(const n of about(t))add(n,t,'into')
 for(const t of offers)for(const n of about(t))add(n,t,'good')
 for(const t of work)for(const n of about(t))add(n,t,'work')
 const wantsHelp=/\b(?:looking for|searching for|seeking|need|want|someone to|teach me|help me)\b/
 const service=mentions(clauses(p.service).filter(s=>!wantsHelp.test(norm(s))))
 // A sentence has to be about something telling. "Loves music" is too thin to go on.
 const lines=[...[p.bio,p.news,p.extra].flatMap(clauses),...clauses(p.service).filter(s=>!wantsHelp.test(norm(s)))].filter(s=>!before.test(norm(s)))
 for(const [n,w] of mentions(lines))if(telling(n)>1&&!known.has(n))add(n,w,'says')
 // "Used to be a sailor" is worth knowing all the same.
 for(const s of split(p.bio).filter(s=>!tender.test(norm(s))))for(const [n,w] of mentioned(s,{all:true}))if(subjects.get(n).past&&!known.has(n))add(n,w,'says')
 const wants=new Map([...mentions(clauses(p.dream))].map(([n,w])=>[n,{word:w,where:'dream'}]))
 for(const [n,w] of mentions([p.bio,p.news,p.extra].flatMap(clauses).filter(s=>asking.test(norm(s)))))if(!wants.has(n))wants.set(n,{word:w,where:'profile'})
 // Butoh is dance too, so someone into tango finds them there.
 const under=new Map(),put=(n,e)=>{if(!under.has(n))under.set(n,[]);under.get(n).push(e)}
 for(const [n,es] of known)for(const e of es){put(n,e);for(const w of subjects.get(n).above)put(w,e)}
 // Words the town was never taught, matched on what's left without the filler.
 const other=new Map(tags.filter(t=>!about(t).length).map(t=>[plain(t),t]))
 return {p,tags,known,under,other,service,wants,offers,text:clauses([p.bio,p.service,p.news,p.extra,p.dream].filter(v=>typeof v==='string').join('\n')),groups:[...list(p.communities),...list(p.projects)],seeking:list(p.seeking)}
}
// Reading a profile is the slow part, so it happens once per edit, not once per visitor.
const used=['id','name','local','tags','spirit','offers','work','bio','service','news','extra','dream','communities','projects','seeking']
const cache=new Map()
function facts(p){
 const mark=JSON.stringify(used.map(k=>p[k]))
 let f=cache.get(mark)
 if(!f){if(cache.size>1500)cache.clear();cache.set(mark,f=read(p))}
 return {...f,p}
}
// The subjects two people share, most telling first. Butoh is enough: no need for Dance too.
function shared(a,b,ok=()=>true){
 const both=[...a.under.keys()].filter(n=>b.under.has(n)&&ok(n))
 return both.filter(n=>!both.some(o=>isWider(n,o))).sort((x,y)=>telling(y)-telling(x))
}
const and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1)
const first=p=>{const name=String(p.name).trim(),w=name.split(/\s+/)[0];return /\.$/.test(w)?name:w}
// A steady shuffle, so equal matches don't send the whole town to the same person.
const spread=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296}
// Group names count only as written, capitals and all, so "stay home" isn't Home.
// A single word that opens a sentence would have a capital anyway.
const mentionsGroup=(text,g)=>g.length>3&&text.some(s=>{const i=(' '+s.replace(/[^\p{L}\p{N}]+/gu,' ')+' ').indexOf(' '+g.replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ');return i>0||i===0&&/\s/.test(g.trim())})
// Every true reason these two might get on, strongest first.
const worth={3:3,2:1.5,1:.5}
const order={into:0,good:1,work:2,says:3}
function reasons(a,b,rare){
 const out=[],who=first(b.p),say=(score,kind,text,strong=true)=>out.push({score,kind,text,strong})
 const mine=new Set(a.tags.map(norm)),weight=t=>{const n=about(t);return n.length?Math.max(...n.map(k=>worth[telling(k)])):worth[3]}
 let same=b.tags.filter(t=>mine.has(norm(t))).sort((x,y)=>weight(y)*rare(norm(y))-weight(x)*rare(norm(x)))
 // Butoh already says dance, so don't list both, and a broad word only when it's all there is.
 same=same.filter(t=>!same.some(o=>o!==t&&about(t).length&&about(t).every(n=>about(o).some(k=>isWider(n,k)))))
 // Film and Movies are one thing, so the first will do.
 same=same.filter((t,i)=>!about(t).length||!same.slice(0,i).some(o=>about(t).every(n=>about(o).includes(n))))
 const told=same.filter(t=>weight(t)>worth[1]);if(told.length)same=told
 const covered=new Set()
 if(same.length){
  const shown=same.slice(0,3),n=about(shown[0])[0]
  say(same.slice(0,4).reduce((s,t)=>s+weight(t)*rare(norm(t)),0),n||plain(shown[0]),'You’re both into '+and(shown)+'.',weight(shown[0])>worth[1])
  for(const t of same)for(const n of about(t)){covered.add(n);for(const w of subjects.get(n).above)covered.add(w)}
 }
 for(const [k,t] of a.other){const u=b.other.get(k);if(u&&norm(u)!==norm(t))say(worth[3]*rare(k),k,'You’re into '+t+', and '+who+' is into '+u+'.')}
 // Other words for the same thing, or the same thing in another part of the profile.
 const half={
  me:{into:t=>'You’re into '+t,good:t=>'You’re good at '+t,work:t=>'You list '+t+' as work',says:t=>'Your profile mentions “'+t+'”'},
  them:{into:t=>who+' is into '+t,good:t=>who+' is good at '+t,work:t=>who+' lists '+t+' as work',says:t=>who+'’s profile mentions “'+t+'”'}}
 const alikeWords={good:t=>'You’re both good at '+t+'.',work:t=>'You both list '+t+' as work.',says:t=>'Both your profiles mention “'+t+'”.'}
 for(const n of shared(a,b)){
  if(covered.has(n))continue
  // The nearest words to the subject itself, then interests before skills before work.
  const near=es=>[...es].sort((x,y)=>(y.n===n)-(x.n===n)||order[x.how]-order[y.how]),x=near(a.under.get(n)),y=near(b.under.get(n))
  let one=x[0],two=y[0];const twin=x.flatMap(e=>y.filter(f=>f.how===e.how&&norm(f.word)===norm(e.word)&&alikeWords[e.how]).map(f=>[e,f]))[0]
  if(twin&&twin[0].n===n)[one,two]=twin
  // A teacher of chess and a teacher of dance don't share much by both teaching.
  if(telling(n)<2&&!subjects.get(n).joins&&!(one.n===n&&two.n===n))continue
  // Two sentences that both happen to hold a word are too thin, unless the word is telling.
  if(one.how==='says'&&two.how==='says'&&telling(n)<3)continue
  // Cousins through a broad subject, such as tango and ballet, are a last resort.
  const direct=one.n===n||two.n===n,soft=(one.how==='says'?.75:1)*(two.how==='says'?.75:1)*(direct?1:.6)
  say(worth[telling(n)]*rare('subject '+n)*soft,n,norm(one.word)===norm(two.word)&&one.how===two.how&&alikeWords[one.how]?alikeWords[one.how](two.word):half.me[one.how](one.word)+', and '+half.them[two.how](two.word)+'.',telling(n)>1)
  covered.add(n);for(const w of subjects.get(n).above)covered.add(w)
 }
 const help=(from,to,n,w,mineFirst)=>{
  const near=(to.under.get(n)||[]).filter(e=>e.how!=='says').sort((x,y)=>(y.n===n)-(x.n===n)),does=near.find(e=>e.how==='good')||near.find(e=>e.how==='work'),likes=near.find(e=>e.how==='into'),serves=to.service.get(n)
  if(!does&&!serves&&!likes)return
  const score=(does||serves?1.3:.9)*worth[telling(n)]*rare('subject '+n)*(mineFirst?1:.8)
  const I=mineFirst?who+' is ':'You’re ',its=mineFirst?who+'’s':'Your',line=(mineFirst?'your ':who+'’s ')+w.where+' mentions “'+w.word+'”.'
  // Say what each page says and leave the rest to them.
  say(score,n,(does?does.how==='good'?I+'good at '+does.word:(mineFirst?who+' lists ':'You list ')+does.word+' as work':likes?I+'into '+likes.word:its+' house note mentions “'+serves+'”')+', and '+line,telling(n)>1)
 }
 // "Publish my novel" also reaches people who write, if nobody nearer turns up.
 const reach=(from,to,mineFirst)=>{for(const [n,w] of from.wants){const at=[n,...subjects.get(n).above].find(k=>to.under.get(k)?.some(e=>e.how!=='says')||to.service.has(k));if(at)help(from,to,at,w,mineFirst)}}
 reach(a,b,true);reach(b,a,false)
 // A group half the town is in says little. A small one says a lot.
 for(const g of new Set([...b.groups.filter(g=>mentionsGroup(a.text,g)||mine.has(norm(g))),...a.groups.filter(g=>mentionsGroup(b.text,g))]))if(!barred(g))say(1.1*rare('group '+norm(g)),norm(g),'You both mention '+g+'.')
 // The same rule for Love as for the rest: both people have to have picked it.
 const both=a.seeking.filter(k=>b.seeking.includes(k)),words={Love:'love',Friends:'friends',Collaboration:'collaboration',Wildcard:'a wildcard'}
 const named=both.filter(k=>Object.hasOwn(words,k))
 if(named.some(k=>k!=='Love')||named.length&&out.length)say(1.2*named.length,'seeking','You’re both looking for '+and(named.map(k=>words[k]))+'.')
 return out.sort((x,y)=>y.score-x.score)
}
// The interests two people share, for the map card and profiles: the same tags, then
// other words for the same thing by the name of what joins them. Tango and ballet give Dance.
const kin=(a,b)=>a.some(x=>b.some(y=>x===y||isWider(x,y)||isWider(y,x)||subjects.get(x).above.some(w=>subjects.get(y).above.includes(w)&&telling(w)>1)))
export const alike=(a,b)=>norm(a)===norm(b)||plain(a)===plain(b)||kin(about(a),about(b))
export function sharedInterests(me,p){
 const a=facts(me),b=facts(p),mine=new Set(a.tags.map(norm))
 // Work alone isn't something people like: two people in sales may both be tired of it.
 // A broad subject has to be on both lists of interests, or bring together kinds of one thing.
 const likes=f=>n=>f.under.get(n).some(e=>telling(n)<2&&!subjects.get(n).joins?e.how==='into'&&e.n===n:e.how==='into'||!subjects.get(n).job)
 const ok=n=>likes(a)(n)&&likes(b)(n)&&!(a.under.get(n).every(e=>e.how==='says')&&b.under.get(n).every(e=>e.how==='says'))
 const names=shared(a,b,ok),same=b.tags.filter(t=>mine.has(norm(t)))
 // Use the word they both chose, when they did.
 const rows=names.map(n=>({t:same.find(t=>about(t).includes(n))||n,w:telling(n),same:same.some(t=>about(t).includes(n))}))
 for(const t of same)if(!about(t).length)rows.push({t,w:3,same:true})
 for(const [k,t] of b.other)if(a.other.has(k)&&!mine.has(norm(t)))rows.push({t,w:3})
 rows.sort((x,y)=>y.w-x.w||!!y.same-!!x.same)
 const out=[];for(const r of rows)if(!out.some(o=>norm(o)===norm(r.t))&&(r.w>1||out.length<2))out.push(r.t)
 return out
}
// The page loads this file too, for the map card and profiles.
if(globalThis.document)Object.assign(globalThis,{sharedInterests,alike})
export function suggestPeople(me,others,{hidden=[],limit=9}={}){
 const a=facts(me),skip=new Set(hidden)
 // People who already live together, or have already been in touch, have met.
 for(const h of me.homes||[])for(const w of h.with||[])if(w.id)skip.add(w.id)
 const pool=others.filter(p=>p.id!==me.id&&p.name&&!p.fixed&&!p.talk&&!p.blocked&&!p.meOnList&&!skip.has(p.id)).map(facts)
 const seen=new Map(),count=k=>seen.set(k,1+(seen.get(k)||0))
 for(const f of pool){
  for(const t of f.tags)count(norm(t))
  for(const k of f.under.keys())count('subject '+k)
  for(const k of f.other.keys())count(k)
  for(const g of f.groups)count('group '+norm(g))
 }
 // Something three people share says more than something half the town does.
 const rare=k=>Math.log2(1+pool.length/(seen.get(k)||1))
 let ranked=pool.map(b=>{
  const why=reasons(a,b,rare)
  const total=why.slice(0,4).reduce((n,r,i)=>n+r.score/(i+1),0)
  // Someone who has joined can say hello back.
  return {b,why,score:total*(b.p.local?1:1.8)*(1+.25*spread(me.id+b.p.id))}
 }).filter(x=>x.why.length)
 const out=[],used=new Map()
 while(ranked.length&&out.length<limit){
  const worth=x=>x.score*.6**(used.get(x.why[0].kind)||0)
  const best=ranked.reduce((m,x)=>worth(x)>worth(m)?x:m)
  ranked=ranked.filter(x=>x!==best)
  used.set(best.why[0].kind,1+(used.get(best.why[0].kind)||0))
  const second=best.why.find(r=>r.kind!==best.why[0].kind&&r.strong)
  out.push({id:best.b.p.id,why:[best.why[0].text,...(second?[second.text]:[])]})
 }
 return out
}
// Hidden people are saved beside the profile, so nobody else is ever sent them.
// Someone who hasn't joined is kept by their record, because their id in town can
// change. They stay hidden after they move in.
const resident=(s,key,scenery)=>{const r=scenery?.record?.(key),phone=r&&scenery.holder(s,r);return s.members.find(p=>p.character===key||phone&&p.phone===phone)?.id||scenery?.idOf?.(key)}
export const hiddenPeople=(s,m,scenery)=>[...new Set((m.notNow||[]).map(h=>h.id||resident(s,h.key,scenery)).filter(Boolean))]
export function hidePerson(s,m,b,scenery){
 if(b.all===true){m.notNow=[];return true}
 const id=typeof b.to==='string'?b.to:'',p=s.members.find(p=>p.id===id&&p!==m&&p.profile.name&&!p.disabled)
 const key=!p&&scenery?.recordOf?.(id)?.sourceKey,entry=p?{id}:key?{key}:null
 if(!entry)return false
 const rest=(m.notNow||[]).filter(h=>(h.id||resident(s,h.key,scenery))!==id)
 m.notNow=b.off===true?rest:[...rest,entry].slice(-400)
 return true
}
// Every open page asks for news every few seconds. Nothing is worked out again
// until something in town has changed.
const done=new WeakMap()
export function meetList(s,m,view,locals,scenery){
 let kept=done.get(s)
 if(!kept)done.set(s,kept=new Map())
 const mark=s.version+':'+view.people.length+':'+locals.length,old=kept.get(m.id)
 // The owner's edits bring a new scenery without changing anything the members saved.
 if(old?.mark===mark&&old.scenery===scenery)return old.value
 const me=view.people.find(p=>p.id===m.id),hidden=hiddenPeople(s,m,scenery)
 const value={people:me?.name?suggestPeople(me,[...view.people,...locals],{hidden}):[],notNow:hidden}
 kept.set(m.id,{mark,scenery,value})
 return value
}
