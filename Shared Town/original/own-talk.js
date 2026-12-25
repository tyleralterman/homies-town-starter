// What a conversation is about. The original always tried for something both
// people share, but it only counted a word-for-word match between two profiles,
// so most talks fell back to "weekend plans". This widens the search, in order:
// 1. a word both have: any word both wrote, not only the names of the town's circles;
// 2. an interest area both have, named as a subject;
// 3. one real interest of either person, which the other asks about;
// 4. the place they are in, then a real place or event in town.
// Only words finished members can already see are used. Closed subjects are never
// picked from one person alone, and with a child present it stays with the place.
const talkThemes={music:'Music',movement:'Dance',books:'Books',colour:'Art',play:'Games',building:'Technology',food:'Food',places:'Community spaces',film:'Film',theatre:'Theatre'}
const talkClosed=/health|therap|medic|heal|clinic|nurs|doctor|psych|counsel|trauma|grief|recover|sober|diet|fitness|body|somatic|massage|spirit|pray|faith|god|relig|church|buddh|christ|jewish|muslim|hindu|meditat|mindful|conscious|soul|sacred|ritual|tantra|reiki|astrolog|tarot|shaman|mystic|psychedel|plant medicine|money|financ|invest|wealth|crypto|parent|mother|father|child|kid|baby|famil|dating|romanc|love|sex|intimacy|relationship|politic|activis|emotion|feeling|inner|self|growth|coach|monetar|montessori|preschool|toddler|school/i
const talkTown=['Green concerts','town picnics','local cafés','weekend markets','the bakery','the bookshop','the boat landing','the campus']
function talkShared(crew){
 const first=crew[0].muse?.themes||[]
 return first.filter(k=>talkThemes[k]&&crew.every(c=>c.muse?.themes?.includes(k))).map(k=>talkThemes[k])
}
// Job titles make odd subjects ("talking about Co-founder"), so they are left out.
const talkThing=/(theat(er|re)|poker|soccer|computer|water|humou?r|colou?r|horror|summer|winter|river|paper|flower|beer|letter|laser|guitar|gather(ing)?|altruism|tourism|activism|journalism|minimalism|magic: the gathering|open mic)$/i
const talkTitle0=/(er|or|ist|ian|ess|guide|professional)$|^(poet|host|ceo|cto|mentor|coach|chef|md|phd)$|^(runs|leads|works|founded|building) |founder|manager|director|officer|lead$/i
const talkTitle={test:w=>!talkThing.test(w)&&talkTitle0.test(w)}
const talkWords=new WeakMap()
// One person's own interests that can stand as a subject. `talk` is the list the
// town already uses for clubhouses: interests, work, skills, communities and
// projects, never the personality or spirit words, with its own barred list applied.
function talkOwn(c){
 let list=talkWords.get(c);if(list)return list
 list=(c.talk||[]).filter(w=>typeof w==='string'&&/^[A-Za-z][A-Za-z '’&:-]{2,28}$/.test(w)&&w.split(' ').length<=3&&!talkClosed.test(w)&&!talkTitle.test(w))
 talkWords.set(c,list);return list
}
const talkFits=w=>typeof w==='string'&&/^[A-Za-z0-9][A-Za-z0-9 '’&:.-]{1,28}$/.test(w)&&w.split(' ').length<=3&&!talkTitle.test(w)
// A child: a toddler in the original, or anyone the Tea leaves out (marked a child, or drawn little).
const talkChild=c=>!!c.h?.toddler||c.highlights===false
// How many people in town carry each word. A word few people have says more about
// the two who share it than one half the town has, so the rarest goes first.
let talkCounted=-Infinity,talkCounts=new Map()
function talkRarity(w){
 const now=Date.now()
 if(!(Math.abs(now-talkCounted)<20000)){
  talkCounted=now;talkCounts=new Map()
  for(const c of new Set(guestKey.values()))for(const k of new Set([...(c.talk||[]),...(c.skills||[])]))talkCounts.set(k,(talkCounts.get(k)||0)+1)
 }
 return talkCounts.get(w)||1
}
// Variety without keeping notes: the town asks for a subject many times during one
// conversation, so the answer has to hold still. Each group gets a turn number that
// steps on every minute and a half, and the subject is read off it.
const talkTurn=crew=>{let h=0;for(const c of crew)for(const ch of String(c.name||''))h=(h*31+ch.charCodeAt(0))>>>0;return Math.floor(Date.now()/90000)+h}
function talkTopics(crew){
 // With a child in the conversation nothing from anyone's profile is named.
 if(crew.some(talkChild))return []
 // Everything both wrote: the town's circle words and any other word they share,
 // rarest first. "Butoh" before "Dance".
 const all=[...new Set([...commonTopics(crew),...(crew[0].talk||[]).filter(w=>talkFits(w)&&crew.every(c=>c.talk?.includes(w)))])].sort((a,b)=>talkRarity(a)-talkRarity(b)||(a<b?-1:1))
 const turn=talkTurn(crew)
 // They take turns through their three rarest.
 if(all.length>1)return [all[turn%Math.min(3,all.length)]]
 const areas=talkShared(crew).filter(w=>w!==all[0])
 // One thing in common: that is the subject. Only when it is a word a great many
 // people have (so the whole town would be heard saying it) does every other turn go
 // to an area they share, or to one of their own interests.
 if(all.length)return turn%2&&talkRarity(all[0])>20?(areas.length?[areas[turn%areas.length]]:crew.some(c=>talkOwn(c).length)?[]:all):all
 return areas.length?[areas[turn%areas.length]]:[]
}
// The place itself, when there is nothing of anyone's to name. The original named a
// pastime for some places ("meditation techniques" in the grove) whoever was there.
const talkPlace={mind:'the mind club',ethics:'the ethics club',climate:'the climate club',tabletop:'the games table',verse:'the poetry corner',lens:'the film club',ventures:'the venture club',
 campus:'the campus',school:'the school',green:'the Green',books:'the bookshop',coffee:'the coffee here',restaurant:'the menu',bakery:'the pastries',music:'the music hall',stage:'the stage',
 fiction:'Thistledown',records:'the record shop',fair:'the fair',garden:'the garden',circus:'the circus tent',film:'the cinema',dance:'the dance floor',grove:'the grove',retreat:'the quiet here',
 writing:'the writing room',gallery:'the exhibition',studio:'the studio',technology:'the workshop',hosting:'the gathering',market:'the market stalls'}
function talkOne(crew,key){
 if(crew.some(talkChild))return
 const pool=crew.flatMap(c=>talkOwn(c))
 return pool.length?pool[talkTurn(crew)%pool.length]:undefined
}

// ---- What the card says ----
// "Talking with Wren about stage directing", on both people's cards, instead of
// "Chatting with" on one and "Listening to" on the other. The subject is one both
// have, so someone looking who shares it can think "me too": then it is shown as a
// badge, like "You both like".
const talkFrom=new Map()   // the phrase heard -> the interest it came from
const talkLabels=new Set(['With','Chatting with','Listening to','Walking and talking with','Riding with'])
const talkBusy=b=>b&&b.caption&&!['chat','listening','idle','walk'].includes(b.action)
// A subject for two people the town paired without one. Held for as long as the same
// people stay together, so it never changes under the reader.
function talkHeld(crew){
 crew=[...crew].sort((a,b)=>a.id-b.id)
 const host=crew[0],key=crew.map(c=>c.id).join('-')
 if(host.talkHeld?.key!==key)host.talkHeld={key,subject:castMoment(crew,'held'+key,currentVenue(host),false).subject}
 return host.talkHeld.subject
}
function talkMine(subject){
 const me=localKey&&guestKey.get(localKey);if(!me)return false
 const low=s=>String(s).trim().toLowerCase(),title=low(talkFrom.get(subject)||subject)
 return [...(me.talk||[]),...(me.skills||[])].some(w=>low(w)===title||low(w)===low(subject))
}
function talkNames(list){
 const shown=list.slice(0,3),more=list.length-shown.length
 return shown.length===2&&!more?memberNames(shown,' and '):memberNames(shown)+(more?' and '+more+' more':'')
}
function talkCard(c,a,lines){
 if(a.choir||!lines.length||!talkLabels.has(lines[0].label))return
 const who=lines[0].list,talking=['chat','listening'].includes(a.action)
 // An activity with its own caption keeps its own card.
 if(!a.subject&&(!talking||a.caption))return
 const place=panelText(a.loc||'')
 // Listening to someone who is playing or showing something, not talking.
 if(!a.subject&&who.length===1&&talkBusy(who[0].state))
  return '<p>With '+talkNames(who)+' · '+panelText(who[0].state.caption)+'</p>'+(place?'<p class="company">At '+place+'</p>':'')
 const subject=a.subject||talkHeld([c,...who])
 if(!subject)return
 const mine=talkMine(subject)
 const topic=mine?'<span style="display:inline-block;padding:1px 9px;border-radius:20px;background:#ffdfa0;color:#122f37">'+panelText(subject)+'</span> <small>you too</small>':panelText(subject)
 let html='<p>'+(a.stroll?lines[0].label:'Talking with')+' '+talkNames(who)+' about '+topic+'</p>'
 if(place)html+='<p class="company">'+(a.stroll?place.replace(/^to /,'Heading to '):'At '+place)+'</p>'
 for(const {label,list} of lines.slice(1))html+='<p class="company"><span>'+label+'</span> '+talkNames(list)+'</p>'
 // The shared-activities line, unless it would only repeat the subject.
 const kin=typeof kinShown==='function'&&kinShown(c,a),low=v=>String(v).trim().toLowerCase()
 if(kin&&low(kin)!==low(subject)&&low(kin)!==low(talkFrom.get(subject)||''))html+='<p class="company"><span>Shared interest</span> '+panelText('✦ '+kin)+'</p>'
 return html
}

// ---- "Inventing a creature with Juniper Vale" ----
// One line for anything done in company: what, then who. It replaces the activity,
// its place, and a separate "With Juniper Vale" row. Names stay links; past three, the
// rest fold into "and 3 others", which opens the full list.
const talkWithLabels=new Set(['With','At the table with','Playing with','On stage with'])
function talkWith(c,a,lines){
 if(a.stroll||!lines.length||!lines[0].list.length)return ''
 // "Hugging Wren", "Waving to Wren", "Dancing with" a crowd: already what-then-who, so
 // only the place goes and a long list folds. "Cheering" keeps its own layout.
 const own=!talkWithLabels.has(lines[0].label)
 if(own&&(a.parts||a.choir||lines[0].label==='Cheering'))return ''
 let what=own?lines[0].label:String(a.caption||words[a.action]||'').trim()
 if(!what)return ''
 const {list}=lines.shift(),open=expandedGroup===c,extra=list.length-3
 // "Inventing a creature together" already says it is shared.
 what=what.replace(/\s+(together|with (each other|one another|friends|a friend))$/i,'')
 let who=extra>0&&!open?memberNames(list.slice(0,3)):list.length===2?memberNames(list,' and '):list.length>2?memberNames(list.slice(0,-1))+' and '+memberNames(list.slice(-1)):memberNames(list)
 if(extra>0)who+=' <button class="morePeople" data-more aria-expanded="'+open+'">'+(open?'Less':'and '+extra+(extra===1?' other':' others'))+'</button>'
 // "Playing with blocks" needs a comma before the second "with".
 if(own)return panelText(what)+' '+who
 return panelText(what)+(/\bwith\b/i.test(what)?', with ':' with ')+who
}
