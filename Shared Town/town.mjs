import {originals,giftDesign} from './workshop/gifts.mjs'
import {studioStyle,options,swatches} from './workshop/studio.mjs'
import {together} from './adventures.mjs'
import motion from './motion.json' with {type:'json'}
import {randomUUID} from 'node:crypto'
import {publicPlaces,buildPlots,clubPlots,homePlots,farPlots} from './places/index.mjs'
import {cleanHomes,memberHomes,onList} from './households.mjs'
import {designs} from './workshop/designs.mjs'
import {hidePerson} from './suggestions.mjs'
import {cleanRoom} from './interiors.mjs'
export function check(ok,reason='Invalid request',status=400){
 if(!ok)throw Object.assign(new Error(reason),{status})
}
const text=(v,n=120)=>typeof v==='string'?v.trim().slice(0,n):''
const one=(v,list)=>list.includes(v)?v:list[0]
const hex=(c,f)=>/^#[a-f0-9]{6}$/i.test(text(c))?text(c):f
// An imported character can keep its own tailoring. It belongs to one outfit
// and is dropped as soon as the member chooses a different one.
const cuts=['','Shirt','Suit','Coat','Petal','Dress','Puffer','Tee','Sweater','Jumpsuit']
function tailoring(c,look){
 if(!c||typeof c!=='object'||c.look!==look)return {}
 const out={look,cut:one(c.cut,cuts)}
 for(const k of ['accent','bottom','trim'])if(hex(c[k],''))out[k]=hex(c[k],'')
 return {cloth:out}
}
export function style(s={}){
 const slot=(key,kind)=>designs.some(d=>d.slot===kind&&d.id===s[key])?s[key]:''
 return {look:Number.isInteger(s.look)&&s.look>=0&&s.look<30?s.look:0,
  height:one(s.height,['standard','shorter','taller']),
  build:one(s.build,['outfit','slim','balanced','athletic','broad','full','stocky']),
  bodyType:one(s.bodyType,['androgynous','male','female']),
  travelForm:one(s.travelForm,Object.keys(motion)),
  shirt:hex(s.shirt,'#13756d'),skin:hex(s.skin,'#ce815a'),locks:hex(s.locks,'#442636'),
  paint:hex(s.paint,'#eba56a'),roof:hex(s.roof,'#20746a'),...studioStyle(s),
  glasses:s.glasses===true,beard:s.beard===true,pin:slot('pin','head'),garden:slot('garden','garden'),
  style:one(s.style,['curls','short','bob','crop','long','straight','ringlets','tight crop','bald','loose','long curls','short curls','neck curls']),
  ...tailoring(s.cloth,s.look)}
}
// Each optional detail stays attached to one of the member's five choices.
// Old profiles retain their flat tags until the member edits their interests.
function cleanPassions(value){
 check(Array.isArray(value)&&value.length<=5,'Choose up to five passions.')
 const names=new Set()
 const clean=v=>{
  const name=text(v,49).replace(/\s+/g,' ')
  check(name&&name.length<=48,'Use 1–48 characters per interest.')
  return name
 }
 return value.map(item=>{
  const name=clean(item?.name),key=name.toLowerCase()
  check(!names.has(key),'Choose each passion once.')
  names.add(key)
  check(Array.isArray(item.details)&&item.details.length<=12,'Choose up to twelve details per passion.')
  const details=new Map()
  for(const choice of item.details){
   const d=clean(choice)
   if(d.toLowerCase()!==key)details.set(d.toLowerCase(),d)
  }
  return {name,details:[...details.values()]}
 })
}
function cleanProfile(v){
 const links=(Array.isArray(v.links)?v.links:[]).slice(0,6).filter(l=>l?.url).map(l=>{
  const url=text(l.url,600)
  check(/^https?:\/\//i.test(url)&&URL.canParse(url)&&!new URL(url).username&&!new URL(url).password,'Use a full web address starting with https://')
  return {url,label:text(l.label,40)||new URL(url).hostname,where:one(l.where,['Both','House','Profile'])}
 })
 const passions=v.passions===undefined?undefined:cleanPassions(v.passions)
 const tags=passions?[...new Set([...passions.map(p=>p.name),...passions.flatMap(p=>p.details)])]:[...new Map((Array.isArray(v.tags)?v.tags:[]).map(t=>text(t,32)).filter(Boolean).map(t=>[t.toLowerCase(),t])).values()].slice(0,12)
 return {name:text(v.name,48),tags,...(passions?{passions}:{}),bio:text(v.bio,450),dream:text(v.dream,700),news:text(v.news,240),
  status:one(v.status,['','Single','In a relationship','Married','It’s complicated']),dating:v.dating===true&&v.adult===true,
  house:text(v.house,50),service:text(v.service,300),links,...(v.plainActivities===true?{plainActivities:true}:{}),...(v.noRomance===true?{noRomance:true}:{}),theme:one(v.theme,['Meadow','Sunset','Night','Lilac']),extra:text(v.extra,600),style:style(v.style??{look:9,pattern:'Plain',build:'balanced'})}
}
// An edit that says which parts it changed leaves every other part as it is now,
// so an editor left open on a computer never undoes what the same person saved on their phone.
// Pages that don't say are read as before: the whole profile.
export function mergeEdit(was,b){
 const sent=b.profile||{}
 if(!was.name||!Array.isArray(b.changed))return sent
 const touched=new Set(b.changed),v={...was}
 for(const k of ['name','bio','dream','news','status','dating','house','service','links','plainActivities','noRomance','theme','extra'])if(touched.has(k))v[k]=sent[k]
 // Tags are worked out from passions, so the two always travel together.
 if(touched.has('tags')||touched.has('passions')){v.tags=sent.tags;v.passions=sent.passions}
 v.style={...was.style}
 for(const k of touched)if(typeof k==='string'&&k.startsWith('style.')){
  const part=k.slice(6)
  if(Object.hasOwn(sent.style||{},part))v.style[part]=sent.style[part]
  else delete v.style[part]
 }
 // These three already keep what's there when they aren't mentioned.
 for(const k of ['seeking','homes','homesHidden'])v[k]=touched.has(k)?sent[k]:undefined
 // Being 18 is confirmed with each change to dating. A yes that was already saved still counts.
 v.adult=sent.adult===true||!touched.has('dating')&&was.dating===true
 return v
}
// What someone is looking for, with the same choices as cuties.app.
export const seekingChoices=['Love','Friends','Collaboration','Wildcard']
export const most3D=150
// A gift taken off the shelf can't be sent again, but whoever was given one keeps it.
export const onShelf=s=>(s.gifts||[]).filter(g=>!g.off)
function givenGifts(s){
 const ids=new Set(s.events.filter(e=>e.type==='gift').map(e=>e.variant))
 for(const m of s.members)for(const e of m.moments||[])if(e.kind==='gift')ids.add(e.variant)
 return ids
}
// The shelf holds 150 gifts in 3D. Past that the oldest one nobody was given drops off.
// If all were given, the oldest leaves the shelf and stays with the friends who have it.
function makeRoom(s,now){
 const given=givenGifts(s)
 s.gifts=s.gifts.filter(g=>!g.off||given.has(g.id)||now-g.off<30*86400000)
 for(let full;(full=onShelf(s).filter(g=>g.model)).length>most3D;){
  const old=full.slice(1).reverse(),spare=old.find(g=>!given.has(g.id))
  if(spare)s.gifts.splice(s.gifts.indexOf(spare),1)
  else old[0].off=now
 }
}
// For the town's owner. Nothing is lost: it can go back for 30 days, or always if someone has one.
export function shelve(s,id,on,now=Date.now()){
 const g=(s.gifts||[]).find(g=>g.id===id&&!g.off!==on)
 check(g,'That gift has already moved. Refresh this page.',409)
 if(on){
  check(![...originals,...onShelf(s)].some(x=>x.name.toLowerCase()===g.name.toLowerCase()),'Another gift has that name now.',409)
  delete g.off
 }else g.off=now
 s.version++
}
export const channels=['talk','chat','match','gift','prank','life','help','intro']
export const phoneDemo=n=>'+120255501'+String(n).padStart(2,'0')
export function newTown(demo){
 const state={members:[],events:[],pairs:{},venues:[],next:0,version:0}
 if(demo){
  for(const [i,[name,tags,dream,house,service]] of [
   ['Juniper Fox','Art,Tea,Meditation','Open a tiny teahouse in an old greenhouse.','Juniper Tea','Drop by for tea and a sketch.'],
   ['Pip Finch','Music,Dance,Tea','Find a drummer for a sunset concert.','Finch Records','Bring a favourite song.'],
   ['Marigold Moon','Art,Gardening,Writing','Illustrate a field guide to wildflowers.','Marigold Press','I draw little maps.'],
   ['Otter Reed','Meditation,Music,Walking','Record a dawn chorus with friends.','Sound Garden','Field recording walks.'],
   ['Kit Cloud','Writing,Dance,Games','Write a two-person mystery.','Cloud House','Tabletop games.']
  ].entries()){
   const m=enrol(state,phoneDemo(i+1));moveIn(state,m)
   m.profile=cleanProfile({name,tags:tags.split(','),dream,house,service,dating:i===1,adult:true,theme:['Meadow','Sunset','Lilac','Night'][i%4],style:{look:i+5,style:['bob','short','long','curls','crop'][i],skin:['#ae613b','#f2ad88','#713c30'][i%3],shirt:['#267874','#ff9a46','#ca5379'][i%3],shape:['shop','dome','tower','cottage'][i%4]}})
  }
 }
 return state
}
// Where someone lives. `plot` is a number the town knew before its land could grow, so an
// older version still opens this save. `land` is the home itself whenever the two differ.
export const homeOf=m=>m.land??m.plot
const drawnAt=process.env.TOWN_MAP==='old'?m=>m.plot:homeOf
// Everywhere someone lives or has built. A sign-in nobody finished holds no home, so it can't grow the town.
export const takenPlots=(state,but)=>new Set([...state.members.filter(p=>p!==but&&!p.unsettled).map(homeOf),...(state.venues||[]).map(v=>v.plot)])
// A friend the owner knows gets the home they are drawn in. Anyone else gets the first one nobody
// lives in or is waited for in, and past the old valley that is new land.
export function nextHome(state,m,scenery){
 const own=scenery?.home?.(state,m),taken=takenPlots(state,m)
 if(own!==undefined&&!taken.has(own))return own
 for(const p of scenery?.held?.(state)||[])taken.add(p)
 return [...homePlots,...farPlots].find(p=>!taken.has(p))
}
function oldPlot(state,m){
 const used=new Set([...state.members.filter(p=>p!==m).map(p=>p.plot),...(state.venues||[]).map(v=>v.plot)]),free=[...buildPlots,...homePlots,...clubPlots]
 return free.find(p=>!used.has(p))??free[0]
}
// Someone in the old valley keeps its number. Whoever only borrowed that number gets another.
function clearOld(state,plot,but){for(const p of state.members)if(p!==but&&p.land!==undefined&&p.plot===plot)p.plot=oldPlot(state,p)}
function moveIn(state,m,scenery){
 if(!m.unsettled&&scenery?.home?.(state,m)===undefined)return
 const home=nextHome(state,m,scenery)
 check(home!==undefined,townFull,409)
 delete m.unsettled
 if(home<farPlots[0]){m.plot=home;delete m.land;clearOld(state,home,m)}
 else{m.land=home;if(state.members.some(p=>p!==m&&p.plot===m.plot))m.plot=oldPlot(state,m)}
}
// The highest plot in use says how far the land reaches. It is the same for everyone and never goes back.
export const landReach=(state,held=[])=>Math.max(state.reach||0,...takenPlots(state),...held)
// Everyone who can't have a home reads the same words, whoever they are.
export const townFull='The town is full right now. Ask your host for a home.'
export function enrol(state,phone,scenery){
 let member=state.members.find(m=>m.phone===phone)
 if(!member){
  member={id:randomUUID(),phone,profile:cleanProfile({}),plot:0,unsettled:true,prefs:{},photo:'',updated:0,lastSeen:0}
  const home=nextHome(state,member,scenery)
  check(home!==undefined,townFull,409)
  member.land=home;member.plot=oldPlot(state,member)
  state.members.push(member)
 }
 return member
}
const pairKey=(a,b)=>[a,b].sort().join(':')
const blocks=(a,b)=>!!a.blocked?.includes(b.id)
// What each side has sent that the other hasn't answered. Requests from before December 24 count as a wassup.
const waitingOn=pair=>pair?.waiting||(pair?.state==='pending'?{[pair.from]:{wassup:true,n:pair.messages?.length||0}}:{})
// Messages someone can send before the other person answers.
export const unanswered=3
// Different people someone can reach in a day, by any means, before those people answer. Friends who
// have ever written back don't count. A whole party is fine; everyone in town, over and over, is not.
export const newPeople=40
export const introsEach=3
const contact=['wassup','talk','chat','doorNote','gift','prank','help','intro']
const contactDetails=v=>/(?:\d[\s.()+-]*){7,}|https?:|www\./i.test(v)||/\b[a-z0-9-]+\.(?:com|org|net|io|co|app|dev|ai|me|ly|gg|xyz|link|site|info|biz|ru|cn|tk|town|example)\b|\S\.[a-z]{2,}\/\S/i.test(v)
const wrote=(s,a,b)=>!!s.pairs[pairKey(a.id,b.id)]?.messages?.some(e=>e.from===a.id)
// Alerts people chose for “someone wants to talk” now cover a wassup.
export const prefOf=type=>type==='wassup'?'talk':type
const enabled=(s,id)=>s.members.find(m=>m.id===id&&m.profile.name&&!m.disabled)
// Their own photo first. If they never chose one, the photo the town already had of them, unless they took it down.
const photoOf=(p,scenery)=>{
 if(p.photo)return {photo:'/photo/'+p.id+'?v='+p.updated}
 const kept=!p.noPhoto&&scenery?.photoFor?.(p)
 return kept?{photo:'/photo/'+p.id+'?v='+kept.v,...(kept.faceAt?{faceAt:kept.faceAt}:{})}:{photo:''}
}
export function snapshot(s,m,{scenery,households,held=scenery?.held?.(s)||[]}={}){
 const near=id=>enabled(s,id)&&!m.blocked?.includes(id)
 const parcel=m.gift?s.events.findLast(e=>e.type==='gift'&&e.to===m.id&&near(e.from)):undefined
 const busy=new Set([...takenPlots(s),...held])
 // Someone still joining sees the home they would get now.
 const at=m.unsettled&&process.env.TOWN_MAP!=='old'?nextHome(s,m,scenery)??drawnAt(m):drawnAt(m)
 const people=s.members.filter(p=>p===m||enabled(s,p.id)).map(p=>{
  // Only names, photos and avatars until someone has signed in and finished joining.
  if(p!==m&&!m.profile.name)return {id:p.id,name:p.profile.name,style:p.profile.style,plot:p===m?at:drawnAt(p),...photoOf(p,scenery),tags:[]}
  const v={...p.profile,id:p.id,plot:p===m?at:drawnAt(p),...photoOf(p,scenery),updated:p.updated,joined:p.joined||0,newsAt:p.newsAt||0,dreamAt:p.dreamAt||0,homeAt:p.homeAt||0,avatarAt:p.avatarAt||0,roomAt:p.roomAt||0,gift:!!p.gift,letter:s.events.some(e=>e.to===p.id&&e.type==='doorNote'&&e.at>p.lastSeen&&(m===p?!m.blocked?.includes(e.from):m.id===e.from))}
  // Saved homes hold private references, so only the checked view goes out.
  delete v.homes;delete v.homesHidden
  // Everyone who has joined can visit. Only what the owner chose is sent, never a guess about them.
  if(p.room)v.room=p.room
  const homes=memberHomes(s,m,p,scenery,households)
  if(homes)v.homes=homes
  if(m!==p&&onList(s,m,p,scenery))v.meOnList=onList(s,m,p,scenery)
  if(m===p&&p.profile.homesHidden)v.homesHidden=true
  if(m!==p){
   if(!m.profile.dating)delete v.dating
   const pair=s.pairs[pairKey(m.id,p.id)]
   const waiting=waitingOn(pair),shown=pair&&pair.state!=='closed'&&!blocks(m,p)
   v.talk=!shown?'':waiting[m.id]?.wassup?'sent':waiting[p.id]?.wassup?'received':'open'
   // A note on a present stays a surprise until it is unwrapped.
   v.thread=shown?(pair.messages||[]).filter(e=>!e.event||e.event!==parcel?.id).map(({event,...e})=>e):[]
   // Only the person who blocked someone can see that they did.
   if(blocks(m,p))v.blocked=true
  }
  return v
 })
 // What someone's avatar did alone, saved before December 25, stays in the save and out of the Inbox.
 const shared=e=>{const p=e.other&&enabled(s,e.other);return !!p&&!blocks(p,m)}
 const events=s.events.filter(e=>e.to===m.id&&near(e.from)&&!(e.other&&m.blocked?.includes(e.other))&&(e.type!=='life'||shared(e))).slice(-80).reverse()
 const moments=(m.moments||[]).filter(e=>near(e.other))
 const wanted=new Set([...events,...moments,parcel].filter(e=>e?.type==='gift'||e?.kind==='gift').map(e=>e.variant))
 const gifts=wanted.size?[...originals,...s.gifts||[]].filter(g=>wanted.has(g.id)):[]
 return {conversations:true,keepsDesigns:true,motion,studioOptions:options,studioColours:swatches,version:s.version,me:m.id,people,prefs:m.prefs,lastSeen:m.lastSeen,
  parcel,events,moments,gifts,
  places:[...publicPlaces,...s.venues],plots:buildPlots.filter(n=>!busy.has(n)),land:landReach(s,held),
  pieces:designs.map(({id,name,slot})=>({id,name,slot}))}
}
const homeKeys=['paint','roof','trimColor','shape','windows','grounds','finial','emblem','foundation','garden','structure','houseArt']
const homeKey=s=>JSON.stringify(homeKeys.map(k=>s?.[k]??null))
// Every house and avatar a member has saved stays theirs. These lists sit beside
// the profile, never inside it, so neighbours are not sent them.
const kinds=['house','avatar'],keptDesigns=40,keptSize=200000
const designOf=(s,kind)=>Object.fromEntries(Object.entries(style(s)).filter(([k])=>homeKeys.includes(k)===(kind==='house')))
const sameDesign=(a,b,kind)=>JSON.stringify(designOf(a,kind))===JSON.stringify(designOf(b,kind))
export function keepDesigns(m,was,now=Date.now()){
 for(const kind of kinds){
  if(sameDesign(was.style,m.profile.style,kind))continue
  const old={id:randomUUID(),at:now,...(kind==='house'?{house:was.house||''}:{}),style:designOf(was.style,kind)}
  const shelf=m.earlier??={}
  // The one in use now is not an earlier one, and each design is listed once.
  const rest=(shelf[kind]||[]).filter(e=>!sameDesign(e.style,was.style,kind)&&!sameDesign(e.style,m.profile.style,kind))
  // The oldest go first when the shelf is full, by number or by size.
  let room=keptSize
  shelf[kind]=[old,...rest].slice(0,keptDesigns).filter(e=>(room-=JSON.stringify(e).length)>=0)
 }
}
export const earlierDesigns=m=>Object.fromEntries(kinds.map(kind=>[kind,(m.earlier?.[kind]||[]).filter(e=>!sameDesign(e.style,m.profile.style,kind))]))
export function change(s,m,b,now=Date.now(),scenery){
 const who=id=>enabled(s,id),p=who(b.to),out=[]
 function log(actor,other,kind,variant=''){
  const list=actor.moments??=[]
  if(list.some(e=>e.other===other.id&&e.kind===kind&&(e.variant||'')===variant&&now-e.at<300000))return
  list.unshift({other:other.id,kind,at:now,...(variant?{variant}:{})})
  if(list.length>48)list.length=48
 }
 function notify(target,type,from,body='',other='',variant='',id=randomUUID(),quiet=false){
  const e={id,to:target.id,from:from.id,type,body,other,variant,at:now}
  s.events.push(e)
  if(target.prefs[prefOf(type)]&&!quiet)out.push(e)
 }
 check(b&&typeof b==='object')
 if(b.op==='profile'){
  if(Array.isArray(b.changed))b={...b,profile:mergeEdit(m.profile,b)}
  const v=cleanProfile(b.profile||{})
  check(v.name,'Choose a display name.')
  if(b.photo!==undefined){
   check(b.photo===''||typeof b.photo==='string'&&b.photo.length<220000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(b.photo),'Choose a smaller photo.')
   m.photo=b.photo
   // Removing a photo also takes down the one the town had, for good.
   if(b.photo)delete m.noPhoto;else m.noPhoto=true
  }
  const seeking=b.profile.seeking===undefined?m.profile.seeking:seekingChoices.filter(k=>Array.isArray(b.profile.seeking)&&b.profile.seeking.includes(k))
  if(seeking){
   check(b.profile.seeking===undefined||!seeking.includes('Love')||b.profile.adult===true,'Please confirm you’re at least 18.')
   v.seeking=seeking
  }
  // A page that doesn't mention homes leaves them exactly as they were.
  const homes=b.profile.homes===undefined?m.profile.homes:cleanHomes(s,m,b.profile.homes,scenery)
  if(homes)v.homes=homes
  if(b.profile.homesHidden===undefined?m.profile.homesHidden:b.profile.homesHidden===true)v.homesHidden=true
  // Tea needs to know what changed, so an unrelated edit never makes old news new again.
  const was=m.profile
  if(!was.name){moveIn(s,m,scenery);m.joined??=now}
  else{
   if(homeKey(was.style)!==homeKey(v.style))m.homeAt=now
   if(!sameDesign(was.style,v.style,'avatar'))m.avatarAt=now
  }
  if(v.news!==was.news)m.newsAt=now
  if(v.dream!==was.dream)m.dreamAt=now
  m.profile=v;m.updated=now
  if(was.name)keepDesigns(m,was,now)
 }else if(b.op==='lookAround'){
  // Whether visitors who haven't signed in may see this member's name, photo, avatar and house.
  m.lookAround=b.on===true
 }else if(b.op==='room'){
  // The inside of someone's own home. There is no way to name anyone else's.
  check(m.profile.name,'Choose a display name first.')
  const chosen=cleanRoom(b.room)
  if(JSON.stringify(chosen)!==JSON.stringify(m.room||{}))m.roomAt=now
  if(Object.keys(chosen).length)m.room=chosen
  else delete m.room
 }else if(b.op==='prefs'){
  m.prefs=Object.fromEntries(channels.map(k=>[k,b.prefs?.[k]===true]))
 }else if(b.op==='offHome'){
  // Someone named as a housemate can take themselves off that list, or go back.
  check(p&&p!==m,'Choose someone in town.')
  const rest=(m.offHomes||[]).filter(id=>id!==p.id)
  m.offHomes=b.off===true?[...rest,p.id].slice(-50):rest
 }else if(b.op==='notNow'){check(hidePerson(s,m,b,scenery),'Choose someone in town.')
 }else if(b.op==='seen'){m.lastSeen=now}
 else{
  check(m.profile.name,'Choose a display name first.')
  if(b.op==='addGift'){
   const design=giftDesign(b.design)
   check(design,'Give it a short name and choose a symbol, colour and collection.')
   s.gifts??=[]
   check(![...originals,...onShelf(s)].some(g=>g.name.toLowerCase()===design.name.toLowerCase()),'That name is taken. Try a different name.',409)
   s.gifts.unshift({...design,id:randomUUID(),made:true})
   makeRoom(s,now)
  }else if(b.op==='place'){
   check(buildPlots.includes(b.plot)&&!takenPlots(s).has(b.plot)&&!scenery?.held?.(s).includes(b.plot),'This plot has been taken. Choose another.',409)
   check(text(b.name)&&s.venues.filter(v=>v.owner===m.id).length<3,'Name your place. Each member can add three places.')
   s.venues.push({id:randomUUID(),at:now,plot:b.plot,owner:m.id,name:text(b.name,50),about:text(b.about,200),style:style(b.style),action:one(b.action,['Dance','Read','Wave','Sip tea'])})
   clearOld(s,b.plot)
  }else if(b.op==='remove'){
   const i=s.venues.findIndex(v=>v.id===b.id&&v.owner===m.id)
   check(i!==-1,'Only the builder can remove this place.',403);s.venues.splice(i,1)
  }else if(b.op==='open'){m.gift=false}
  else{
   check(p&&p!==m,'Choose someone in town.')
   if(b.op==='block'){
    // Private to the person who blocks. What was said before is kept, and comes back if they unblock.
    const rest=(m.blocked||[]).filter(id=>id!==p.id)
    m.blocked=b.on===true?[...rest,p.id].slice(-200):rest
    // A present still at the door from someone just blocked goes too.
    if(b.on===true&&m.gift&&s.events.findLast(e=>e.type==='gift'&&e.to===m.id)?.from===p.id)m.gift=false
    s.version++
    return out
   }
   // Someone who once said no to a talk request can't be reached by that person until they write first.
   const saidNo=x=>{const old=s.pairs[pairKey(m.id,x.id)];return old?.state==='closed'&&old.from===m.id}
   const shut=blocks(m,p)||blocks(p,m)||saidNo(p)
   if(b.op==='moment'&&(blocks(m,p)||blocks(p,m)))return []
   check(!blocks(m,p),'You blocked '+p.profile.name+'. Unblock them first.',403)
   check(!shut,p.profile.name+' can’t be reached right now.',403)
   const key=pairKey(m.id,p.id)
   function roomFor(...targets){
    const reached=new Set(s.events.filter(e=>e.from===m.id&&e.to!==m.id&&contact.includes(e.type)&&now-e.at<86400000).map(e=>e.to))
    for(const id of reached){const q=s.members.find(x=>x.id===id);if(q&&wrote(s,q,m))reached.delete(id)}
    for(const q of targets)if(!wrote(s,q,m))reached.add(q.id)
    check(reached.size<=newPeople||targets.every(q=>wrote(s,q,m)),'You’ve reached out to a lot of people today. Try again tomorrow.',429)
   }
   if(contact.includes(b.op)&&b.op!=='intro')roomFor(p)
   let alerted=false
   // Everything two people send each other sits in one thread. Nobody has to agree first, so
   // until the other person answers there is one wassup and a few messages, and no more.
   function reach(kind,body='',event='',back=false){
    const was=s.pairs[key]?.state==='closed'?undefined:s.pairs[key],messages=was?.messages||[]
    const mine=waitingOn(was)[m.id]||{n:0}
    check(kind!=='wassup'||!mine.wassup,p.profile.name+' hasn’t answered your last wassup yet.',409)
    check(kind!=='prank'||(mine.pranks||0)<unanswered,'Give '+p.profile.name+' a chance to get you back first.',429)
    // One alert a day for what is still waiting for an answer, and one for the wassup. The rest is in their Inbox.
    alerted=kind!=='wassup'&&now-(mine.alert||-Infinity)<86400000
    if(body){
     check(was?.state==='connected'||messages.some(e=>e.from===p.id)||!contactDetails(body),'Leave numbers and links out until they write back.')
     check(mine.n<unanswered,'Give '+p.profile.name+' a chance to write back first.',429)
     check(messages.filter(e=>e.from===m.id&&now-e.at<60000).length<12,'Wait a minute before sending more.',429)
    }
    const pair=s.pairs[key]={state:was?.state==='connected'?'connected':'open',messages,
     // Whatever they send is an answer, so nothing of theirs is waiting any more.
     waiting:{[m.id]:{...(mine.wassup||kind==='wassup'&&!back?{wassup:true}:{}),n:mine.n+(body?1:0),alert:!alerted&&p.prefs[prefOf(kind)]?now:mine.alert,
      ...(mine.pranks||kind==='prank'?{pranks:(mine.pranks||0)+(kind==='prank'?1:0)}:{})}}}
    if(body||kind==='wassup')pair.messages.push({from:m.id,body,at:now,...(kind==='chat'?{}:{kind}),...(event?{event}:{})})
    if(pair.messages.length>60)pair.messages.shift()
   }
   if(b.op==='chat'){
    const body=text(b.body,480)
    check(body,'Write a message first.')
    reach('chat',body);notify(p,'chat',m,body,'','',undefined,alerted)
   }else if(b.op==='wassup'||b.op==='talk'){
    // A page opened before this changed still sends "talk".
    const back=!!waitingOn(s.pairs[key])[p.id]?.wassup,body=text(b.body||b.note,240)
    // A wassup back is the answer, so it doesn't ask for another one.
    reach('wassup',body,'',back);notify(p,'wassup',m,body,'',back?'back':'',undefined,alerted)
   }else if(b.op==='pass'){
    check(false,'The town was just updated. Refresh this page.')
   }else if(b.op==='moment'){
    check(m.id===b.viewer&&['meet','chat','dance','picnic','tea','breath','yoga','music','study','walk','hug'].includes(b.kind))
    log(m,p,b.kind)
    return []
   }else{
    check(['prank','help','gift','intro','doorNote'].includes(b.op))
    const recent=s.events.filter(e=>e.from===m.id&&e.type===b.op&&now-e.at<3600000)
    check(recent.length<30&&!recent.some(e=>e.type===b.op&&e.to===p.id&&now-e.at<60000),'Give them a minute before sending another.',429)
    if(b.op==='doorNote'){
     const note=text(b.body,240)
     check(note,'Write a note first.');reach('doorNote',note)
     notify(p,'doorNote',m,note,'','',undefined,alerted)
    }else if(b.op==='intro'){
     const q=who(b.other)
     check(q&&q!==p&&q!==m,'Pick two different friends.')
     check(![[p,q],[q,p],[m,q],[q,m]].some(([a,c])=>blocks(a,c))&&!saidNo(q),'That introduction can’t be made right now.',403)
     const words=text(b.body,220)
     check(!contactDetails(words),'Leave numbers and links out of an introduction.')
     for(const x of [p,q])check(s.events.filter(e=>e.type==='intro'&&e.from===m.id&&e.to===x.id&&now-e.at<86400000).length<introsEach,'That’s enough introductions for '+x.profile.name+' today.',429)
     roomFor(p,q)
     const told=x=>s.events.some(e=>e.type==='intro'&&e.from===m.id&&e.to===x.id&&now-e.at<86400000),quiet=[told(p),told(q)]
     notify(p,'intro',m,words,q.id,'',undefined,quiet[0]);notify(q,'intro',m,words,p.id,'',undefined,quiet[1])
    }else{
     if(b.op==='gift'){
      check(!p.gift,'There’s already a present at this door.')
      check([...originals,...onShelf(s)].some(g=>g.id===(b.variant??'mixtape')),'Please choose a gift.')
     }
     if(b.op==='help')check(text(b.body),'Add a question or offer.')
     const variant=b.op==='help'?(b.variant==='ask'?'ask':'offer'):b.op==='gift'?(b.variant??'mixtape'):
      b.op==='prank'?one(b.variant,['confetti','ducks','rain']):''
     const note=b.op==='help'?text(b.body,300):text(b.body,100)
     // Everything that can say no comes before anything changes.
     const id=randomUUID();reach(b.op,note,b.op==='gift'&&note?id:'')
     if(b.op==='gift')p.gift=true
     if(b.op==='gift'||b.op==='prank'){log(p,m,b.op,variant);log(m,p,b.op,variant)}
     notify(p,b.op,m,note,'',variant,id,alerted)
    }
   }
  }
 }
 s.version++
 return out
}
// Now and then two avatars who share an interest get up to something, and both people hear of it.
// Never while the last one is still unread, so these can't pile up.
export const adventureGap=3*86400000
export function spontaneous(s,now,draw=Math.random,away=new Set()){
 const around=p=>!p.disabled&&p.profile.name&&!away.has(p.id),people=s.members.filter(around)
 const out=[],last=new Map(),met=new Map()
 for(const e of s.events)if(e.type==='life'&&e.other){last.set(e.to,e);(met.get(e.to)||met.set(e.to,[]).get(e.to)).push(e)}
 // One about someone who has since left or been blocked isn't in the Inbox, so it isn't waiting.
 const waiting=(m,e)=>{const p=people.find(p=>p.id===e.other);return e.at>m.lastSeen&&!!p&&!blocks(m,p)&&!blocks(p,m)}
 const due=m=>last.has(m.id)?now-last.get(m.id).at>=adventureGap&&!waiting(m,last.get(m.id)):now-m.updated>=86400000
 const ready=new Set(people.filter(due))
 for(const m of ready){
  const past=(met.get(m.id)||[]).slice(-3).filter(e=>now-e.at<60*86400000),recent=new Set(past.map(e=>e.other)),said=new Set(past.map(e=>e.body))
  const friends=people.filter(p=>p!==m&&!blocks(m,p)&&!blocks(p,m))
   .map(p=>[p,together(m.profile,p.profile).filter(l=>!said.has(l))]).filter(([,l])=>l.length)
  // Someone new, and someone who hears of it too, before the same friend again.
  const fresh=friends.filter(([p])=>!recent.has(p.id)),pool=fresh.length?fresh:friends
  const both=pool.filter(([p])=>ready.has(p)),from=both.length?both:pool
  if(!from.length)continue
  const [friend,choices]=from[Math.floor(draw()*from.length)],few=choices.slice(0,3),body=few[Math.floor(draw()*few.length)]
  for(const [me,other] of ready.has(friend)?[[m,friend],[friend,m]]:[[m,friend]]){
   const e={id:randomUUID(),to:me.id,from:me.id,type:'life',body,other:other.id,at:now}
   s.events.push(e);ready.delete(me)
   if(me.prefs.life)out.push(e)
  }
  s.version++
 }
 return out
}
export function message(s,event,url){
 const person=enabled(s,event.from),target=enabled(s,event.to)
 if(!person||!target||!target.prefs[prefOf(event.type)]||blocks(target,person)||blocks(person,target))return
 const {type}=event,name=person.profile.name,link=url+'/#person/'+person.id
 if(type==='talk'||type==='wassup'||type==='chat'){
  const who=name.replace(/\s+/g,' ').replace(/(?:\d[\s.()+-]*){7,}|https?:\/\/\S+|www\.\S+/gi,'').trim()||'A neighbour'
  // Says that someone reached out, never what they wrote. The carriers are reviewing these words, so they stay.
  const headline=who+(type==='chat'?' sent you a message.':' would like to talk.')
  return {to:target.phone,body:['Homies Town',headline,(type==='chat'?'Read and reply':'View profile and respond')+'\n'+link,'Reply STOP to opt out.'].join('\n\n')}
 }
 if(type==='match')return
 if(type==='intro'){
  const peer=enabled(s,event.other)
  if(!peer)return
  const safe=x=>x.replace(/(?:\d[\s.()+-]*){7,}|https?:\/\/\S+|www\.\S+/gi,'').trim()||'a neighbour'
  return {to:target.phone,body:'Homies Town · '+safe(name)+' thinks you should meet '+safe(peer.profile.name)+'. View the introduction and decide in town '+url+'/#inbox Reply STOP to opt out.'}
 }
 const headline=type==='life'?'Your avatars: '+event.body+' with '+(enabled(s,event.other)?.profile.name||'a neighbour')+'.':name+' '+({intro:'suggested a connection.',help:event.variant==='ask'?'has a question.':'offered help.',gift:'left a present.',prank:'sent a prank.'}[type])
 return {to:target.phone,body:'Homies Town · '+headline+' '+(type==='intro'?url+'/#inbox':link)+' Reply STOP to opt out.'}
}
