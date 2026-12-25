import {alertsToOffer,countAlerts} from './texts.mjs'
import {daily,outOfMail} from './daily.mjs'
import {categories,originals,giftDesign} from './workshop/gifts.mjs'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,createReadStream,mkdirSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {newTown,phoneDemo,enrol,snapshot,check,change,spontaneous,message,earlierDesigns,prefOf,onShelf,shelve} from './town.mjs'
import {households as householdRules} from './households.mjs'
import {designer} from './designer.mjs'
import {concertDesk,sendSong} from './concert.mjs'
import {teaDesk} from './tea.mjs'
import {meetList} from './suggestions.mjs'
import {eventDesk} from './events.mjs'
import {ownCrew} from './places/own-crew.mjs'
const env=process.env
const limit=1024*260
const hash=v=>createHash('sha256').update(v).digest('hex')
const files={'/resident-card.js':'web/resident-card.js','/meet.js':'web/meet.js','/meet.css':'web/meet.css','/storybook.css':'web/storybook.css','/season.js':'dist/season.js','/welcome-holiday.webp':'web/welcome-holiday.webp','/phone.js':'dist/phone.js','/gifts.js':'web/gifts.js','/gift3d.js':'dist/gift3d.js','/ready-gifts.json':'web/ready-gifts.json','/sounds.json':'web/sounds.json','/dictate.js':'web/dictate.js',"/social.js":"web/social.js","/social.css":"web/social.css",'/':'web/index.html','/sw.js':'web/sw.js','/updating.html':'web/updating.html','/phone-in.js':'web/phone-in.js','/app.js':'web/app.js','/theme.css':'web/theme.css','/map.html':'web/map.html','/map.js':process.env.TOWN_MAP==='old'?'dist/map-old.js':'dist/map.js','/studio.js':'dist/studio.js'}
// Someone who leaves halfway through a picture mustn't leave its file open.
function sendFile(file,res){
 const from=createReadStream(file).on('error',()=>{if(res.headersSent)return res.destroy();res.statusCode=404;res.setHeader('Cache-Control','private, no-store');res.end()})
 if(res.destroyed)return from.destroy()
 res.on('close',()=>from.destroy());from.pipe(res)
}
// How the town tells what two people share. Only for people who have finished joining.
const memberFiles={'/suggestions.js':'suggestions.mjs','/common-ground.mjs':'common-ground.mjs'}
// A fingerprint of a file's contents, worked out again only when the file changes.
const stamps=new Map()
const stamp=file=>{const s=statSync(file),k=s.size+' '+s.mtimeMs,had=stamps.get(file);if(had?.k===k)return had.tag;const tag='"'+hash(readFileSync(file)).slice(0,20)+'"';stamps.set(file,{k,tag});return tag}
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/manifest+json'}
// The first visit: its own styles, the card chats show, and the home screen icons.
Object.assign(files,{'/first-visit.css':'web/first-visit.css','/share.jpg':'web/share.jpg','/alerts-page.jpg':'web/alerts-page.jpg','/apple-touch-icon.png':'web/apple-touch-icon.png','/icon-192.png':'web/icon-192.png','/icon-512.png':'web/icon-512.png','/icon-mask.png':'web/icon-mask.png','/manifest.webmanifest':'web/manifest.json'})
import {digits} from './phone.mjs'
import {lookAround,network,robots} from './look.mjs'
export {digits}
export async function provider(url,form){
 const auth=Buffer.from(env.TWILIO_ACCOUNT_SID+':'+env.TWILIO_AUTH_TOKEN).toString('base64')
 const r=await fetch('https://'+url,{method:'POST',headers:{Authorization:'Basic '+auth},body:new URLSearchParams(form),signal:AbortSignal.timeout(10000)})
 check(r.ok,'Text service unavailable or code expired. Try again.',503)
 return r.json()
}
export function createTown({demo=false,rehearsal,invites,guestMail,port=4207,path,origin,transport=provider,interpret=designer(),households=householdRules,concerts=concertDesk(),gossip=teaDesk(),behaviors,sky,liveEvents=eventDesk(),lookOpen=process.env.TOWN_LOOK_AROUND==='open'}={}){
 process.umask(0o077)
 const group=guestMail?.group?guestMail:null
 const emailEnabled=!!guestMail&&(!group||group.emailEnabled)
 if(guestMail)check(invites instanceof Set,'Email invites need an isolated playtest.')
 if(invites){
  check(!demo&&!rehearsal&&!path&&origin?.startsWith('https://')&&new URL(origin).origin===origin&&invites instanceof Set,'Use isolated HTTPS playtest settings.')
  interpret=designer({pilot:true})
 }
 if(rehearsal)check(!demo&&!path&&!origin,'Use a fresh, isolated rehearsal.')
 const url=demo||rehearsal?'http://127.0.0.1:'+port:origin
 if(!demo&&!rehearsal&&!invites){
  check(/^https:\/\//.test(url)&&new URL(url).origin===url,'Set TOWN_ORIGIN to your HTTPS origin.')
  for(const k of ['TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_VERIFY_SID','TWILIO_SERVICE_SID','TOWN_ALLOWLIST'])check(env[k],'Missing '+k)
 }
 const allow=()=>invites?state.members.map(p=>p.phone):demo||rehearsal?Array.from({length:6},(_,i)=>phoneDemo(i)):readFileSync(env.TOWN_ALLOWLIST,'utf8').split(/\s+/).filter(x=>/^\+[1-9]\d{7,14}$/.test(x))
 const db=new DatabaseSync(path||':memory:')
 db.exec('CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY,json TEXT);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,member TEXT,expires INTEGER);CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY,n INTEGER,expires INTEGER)')
 const archive=group?.archive
 // Members of a saved town stay signed in through restarts. Only a one-way
 // fingerprint of each sign-in is kept, so the file can't be used to sign in.
 const logins=archive?.logins||db,stay=archive?400*86400:86400
 // A saved town writes everything again on each save, so changes that arrive together share one.
 // Nobody is told their change worked until it is on disk: see kept(). If a save fails, the town
 // goes back to what is on disk and everyone waiting hears that it didn't work.
 let onDisk,waiting=null,timer,due=Infinity,rest=0
 function flush(){
  if(!waiting)return
  clearTimeout(timer);due=Infinity
  const {ok,no}=waiting,began=performance.now();waiting=null
  try{archive.save(state);onDisk=state;ok()}catch(e){state=onDisk;no(e)}
  // Leave at least as long again for answering people.
  rest=performance.now()+Math.min(1000,performance.now()-began)
 }
 // Call it, then put the new town in `state` before anything else runs.
 // Small things nobody waits for, such as avatars meeting, can go with the next save.
 function save(s,later=false){
  group?.scenery?.keep?.(s)
  if(!archive)return db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)').run(JSON.stringify(s))
  if(!waiting){waiting={};waiting.done=new Promise((ok,no)=>Object.assign(waiting,{ok,no}));waiting.done.catch(()=>console.error('A save failed. The town went back to the last one.'))}
  const at=Math.max(performance.now()+(later?5000:0),rest)
  if(at<due){clearTimeout(timer);due=at;timer=setTimeout(flush,Math.max(0,at-performance.now()))}
 }
 const kept=()=>waiting?.done
 // A change works on its own copy of the town. Photos are only ever swapped whole, so they are shared, not copied.
 const copy=()=>{
  const next=structuredClone({...state,members:state.members.map(({photo,...m})=>m)})
  state.members.forEach((m,i)=>{next.members[i].photo=m.photo})
  return next
 }
 if(archive)process.on('exit',flush)
 let state=(archive?archive.read():JSON.parse(db.prepare('SELECT json FROM state').get()?.json||'null'))||newTown(demo||!!rehearsal)
 onDisk=state
 if(rehearsal)rehearsal.homeId=enrol(state,phoneDemo(0)).id
 // The Mac's own panel corrects claims through the running town, never the file.
 if(group){
  group.world=()=>state
  group.shelve=(id,on)=>{const next=copy();shelve(next,id,on);save(next);state=next;flush();check(state===next,'That didn’t save. Please try again.',500)}
  group.correct=change=>{
   const next=copy(),{account,draft,...result}=change(next)
   group.scenery?.keep?.(next)
   if(archive)archive.correct(next,account,draft)
   else save(next)
   group.redraft(account,draft)
   state=next
   if(archive)onDisk=next // It took everything still waiting with it.
   return result
  }
 }
 const access=()=>{
  const phones=allow()
  for(const m of state.members)m.disabled=!phones.includes(m.phone)
  return phones
 }
 // Emails for people signing back in, for the whole town.
 const mailRoom=daily(100)
 function rate(key,n,period){
  if(demo&&!key.startsWith('avatar:'))return
  db.prepare('DELETE FROM limits WHERE expires<?').run(Date.now())
  const count=db.prepare('INSERT INTO limits VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 RETURNING n').get(hash(key),Date.now()+period).n
  check(count<=n,'Try again a little later.',429)
 }
 const verify='verify.twilio.com/v2/Services/'+env.TWILIO_VERIFY_SID+'/'
 async function deliver(events){
  if(guestMail){
   for(const e of events){
    const member=state.members.find(p=>p.id===e.to)
    if(!member?.prefs[prefOf(e.type)]||!['wassup','chat','intro','gift','prank'].includes(e.type))continue
    try{
     rate('email:'+member.id,8,3600000)
     // Its own allowance, so busy members can't use up the emails people need to sign in.
     if(group)rate('group-notes',180,86400000)
     await guestMail.notify(member.phone,e.type,url)
    }catch{console.warn('Email unavailable. The update is in the town inbox.')}
   }
   return
  }
  if(demo||invites)return
  for(const e of events)try{
   access()
   const msg=message(state,e,url)
   if(!msg)continue
   rate('sms'+msg.to,30,3600000)
   if(rehearsal){await rehearsal.deliver(state,e,msg,url);continue}
   await transport('api.twilio.com/2010-04-01/Accounts/'+env.TWILIO_ACCOUNT_SID+'/Messages.json',{To:msg.to,MessagingServiceSid:env.TWILIO_SERVICE_SID,Body:msg.body})
  }catch{console.warn('SMS not confirmed. The notice remains in town.')}
 }
 // Closed since 24 December 2026: only people who sign in see friends. TOWN_LOOK_AROUND=open
 // brings back Look around. Before that, ask every member again: old yes answers are still
 // saved from when they were asked, and they may no longer hold.
 const look=group&&emailEnabled&&lookOpen?lookAround():null
 // Cloudflare fills this in for visitors. The town itself only listens on this machine.
 const from=req=>network(req.headers['cf-connecting-ip'])
 const tick=setInterval(()=>{access();const next=copy(),events=spontaneous(next,Date.now(),Math.random,new Set(without().members.filter(p=>p.out).map(p=>p.id)));if(next.version!==state.version){save(next);state=next;void deliver(events)}},3600000).unref()
 // Someone the owner took out of town after they joined keeps their account and
 // still sees everything. Everyone else, signed in or not, stops seeing them until it is undone.
 const without=me=>{
  const out=new Set((group?.scenery?.records||[]).filter(r=>r.out).map(r=>group.scenery.holder(state,r)).filter(Boolean))
  return out.size?{...state,members:state.members.map(p=>p!==me&&out.has(p.phone)?{...p,disabled:true,out:true}:p)}:state
 }
 // The homes of people who haven't joined are the same for every finished member, so they are worked out once per change.
 const drawn=new WeakMap()
 const heldAt=new WeakMap(),heldNow=()=>{const scenery=group?.scenery;if(!scenery?.held)return [];let had=heldAt.get(state);if(had?.scenery!==scenery)heldAt.set(state,had={scenery,list:scenery.held(state)});return had.list}
 const homes=m=>{
  const scenery=group?.scenery;if(!scenery)return
  let had=m.profile.name&&drawn.get(state)
  if(had?.scenery!==scenery){const list=scenery(state,m);had={scenery,list,rev:hash(JSON.stringify(list)).slice(0,16)};if(m.profile.name)drawn.set(state,had)}
  return had
 }
 const texts=setInterval(()=>{if(group?.phone?.textsReady){access();void group.phone.tick(state,without).catch(()=>console.warn('Texts paused for a moment.'))}},30000).unref()
 const server=createServer(async(req,res)=>{
  const key=req.url.split('?')[0],send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(url?.startsWith('https://'))res.setHeader('Strict-Transport-Security','max-age=31536000')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'")
  try{
   const viaPhone=!!(rehearsal?.phoneOrigin&&req.headers.host===new URL(rehearsal.phoneOrigin).host)
   const ownerDevice=viaPhone&&!!rehearsal.tailOwner&&req.socket.remoteAddress==='127.0.0.1'&&req.headers['tailscale-user-login']===rehearsal.tailOwner
   if(rehearsal&&!viaPhone)check(req.headers.host===new URL(url).host&&!req.headers['tailscale-user-login'],'Private test only',403)
   if(demo)check(req.headers.host===new URL(url).host,'Local preview only',403)
   // The texts policy is public once phone sign-in is on, and doesn't exist before that.
   if(['/texts','/terms','/privacy'].includes(key)&&req.method==='GET'&&group?.phone?.ready){res.setHeader('Content-Type',mime.html);return sendFile(key==='/privacy'?'web/privacy.html':'web/texts.html',res)}
   const file=Object.hasOwn(files,key)?files[key]:/^\/(small-(bg[0-5](-\d)?\.webp|depth(-\d)?\.png)|(cover|marks)-land\.(webp|json))$/.test(key)?'dist'+key:/^\/terrain\/(bg[0-5](-\d)?\.webp|ids\.png|depth(-\d)?\.png)$/.test(key)?key.slice(1):/^\/close\/[ab]\/[0-5cd]\/\d\d?-\d\d?\.webp$/.test(key)?key.slice(1):null
   if(file&&['GET','HEAD'].includes(req.method)){
    res.setHeader('Content-Type',mime[file.split('.').pop()])
    if(key.startsWith('/terrain/')||key.startsWith('/close/')||key.startsWith('/small-')||/-land\./.test(key)||key.startsWith('/welcome-')||/^\/(share|icon-|apple-touch)/.test(key))res.setHeader('Cache-Control','public, max-age=86400')
    else try{
     // Code and styles: the browser keeps its copy and asks whether it changed, so a
     // return visit doesn't download the map again and a deploy still shows at once.
     const tag=stamp(file);res.setHeader('Cache-Control','private, no-cache');res.setHeader('ETag',tag)
     if((req.headers['if-none-match']||'').split(',').some(t=>t.trim().replace(/^W\//,'')===tag)){res.statusCode=304;return res.end()}
    }catch{}
    if(req.method==='HEAD')return res.end()
    sendFile(file,res);return
   }
   // The weather in New York, a few numbers the same for everyone. See sky.mjs.
   if(key==='/sky.json'&&req.method==='GET'){res.setHeader('Cache-Control','public, max-age=120');return send({sky:sky?.current()||null})}
   if(key==='/robots.txt'&&req.method==='GET'){res.setHeader('Content-Type','text/plain; charset=utf-8');return res.end(robots)}
   const sessionName=rehearsal?'ht_test_'+port:demo?'ht_demo_'+port:'ht'
   const token=hash((req.headers.cookie||'').match(new RegExp('(?:^|; *)'+sessionName+'=([a-f0-9]{64})'))?.[1]||'')
   const session=logins.prepare('SELECT member,expires FROM sessions WHERE token=? AND expires>?').get(token,Date.now())
   const phones=access()
   let m=state.members.find(x=>!x.disabled&&x.id===session?.member)
   if(m&&rehearsal&&req.headers['x-test-seat']){
    m=state.members.find(x=>x.id===req.headers['x-test-seat']&&x.profile.name)||m
   }
   if(Object.hasOwn(memberFiles,key)&&['GET','HEAD'].includes(req.method)){
    if(!m?.profile.name)return send({error:'Not found'},404)
    const tag=stamp(memberFiles[key]);res.setHeader('Content-Type',mime.js);res.setHeader('Cache-Control','private, no-cache');res.setHeader('ETag',tag)
    if((req.headers['if-none-match']||'').split(',').some(t=>t.trim().replace(/^W\//,'')===tag)){res.statusCode=304;return res.end()}
    return res.end(req.method==='HEAD'?undefined:readFileSync(memberFiles[key]))
   }
   if(req.method==='GET'&&key.startsWith('/pic/')){
    const visiting=!m&&!!look?.holds(req.headers.cookie)
    if(visiting)check(look.picture(from(req),req.headers.cookie),'Try again a little later.',429)
    const data=group?.scenery?.picture?.(visiting?without():state,m,key,visiting)
    if(!data)return send({error:'Not found'},404)
    res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','private, max-age=604800');res.end(data);return
   }
   const current=()=>{
    m=state.members.find(p=>p.id===m.id)||m // Others may have saved while this one waited.
    const v=snapshot(without(m),m,{scenery:group?.scenery,households,held:heldNow()})
    v.homesSeen=households.visibleTo==='members'
    if(look)v.lookAround=m.lookAround??null
    if(group?.scenery?.eligible?.(m))v.canClaim=true
    const here=homes(m),locals=here?.list
    if(m.profile.name)v.meet=meetList(state,m,v,locals||[],group?.scenery)
    if(locals){
     // About 160 homes rarely change. A page that already has them skips the resend.
     v.localsRev=here.rev
     if(req.headers['x-locals']!==v.localsRev)v.locals=locals
    }
    // What each person gets up to. Finished members only: see behaviors.mjs.
    behaviors?.dress(v,m)
    // Tonight's event on the Green: the same cast for everyone. See events.mjs.
    if(m.profile.name)try{v.event=liveEvents.forMember(()=>{const s=without();return [...s.members.filter(p=>!p.disabled&&p.profile.name).map(p=>({...p.profile,id:p.id})),...group?.scenery?.(s,m)||[]]})}catch(e){console.error('The event is left out: '+e.message)} // Never worth a page that won't load.
    // The Gossip Girls and the town's songs. See tea.mjs.
    if(m.profile.name)gossip.dress({people:v.people,locals:locals||[],set teaHosts(x){v.teaHosts=x},set songs(x){v.songs=x}},state,group?.scenery)
    // Who belongs at a town's own landmarks. Finished members only.
    if(m.profile.name)ownCrew(v,new Set([...v.people,...locals||[]].map(p=>p.id)),state,group?.scenery)
    if(invites)for(const p of v.people)delete p.number
    if(guestMail&&!m.profile.name)v.welcome=guestMail.preview(m.phone)
    // A concert on the Green, while one is on: the band and the crowd. See concert.mjs.
    if(m.profile.name){
     const on=concerts.forMember(()=>{const s=without();return [...s.members.filter(p=>!p.disabled&&p.profile.name).map(p=>({...p.profile,id:p.id})),...group?.scenery?.(s,m)||[]]},key=>state.members.find(p=>p.character===key)?.id||group?.scenery?.idOf?.(key)||'')
     if(on)v.concert=on
    }
    return rehearsal?rehearsal.view(v):v
   }
   const cookie=(v,seconds)=>res.setHeader('Set-Cookie',sessionName+'='+v+'; HttpOnly; Path=/; SameSite=Lax; Max-Age='+seconds+(demo||rehearsal&&!viaPhone?'':'; Secure'))
   const view=()=>({demo,...(invites?{pilot:true}:{}),...(group?{groupPilot:true}:{}),...(emailEnabled?{emailPilot:true}:{}),...(look?{lookOpen:true}:{}),...(group?.phone?.ready?{phoneSignIn:true,...(m?{phone:group.phone.mine(m.phone),askAlerts:alertsToOffer(m,group.phone.mine(m.phone))}:{})}:{}),...(rehearsal?{practice:true,sms:!!rehearsal.sms,verifySms:!!rehearsal.verifySms,setup:!!rehearsal.setup,paired:rehearsal.paired,viaPhone,ownerDevice}:{}),...(demo?{motionStudio:true,designStudio:true}:{}),...(m?{...current(),avatarAI:!!interpret,localAI:!!interpret?.local,designedBy:interpret?.maker||''}:{})})
   if(req.method==='GET'&&key==='/api'){
    if(m)group?.phone?.active(m.phone)
    // Each visit extends the sign-in, at most once a week.
    if(archive&&m&&session.expires<Date.now()+(stay-7*86400)*1000){
     logins.prepare('UPDATE sessions SET expires=? WHERE token=?').run(Date.now()+stay*1000,token)
     cookie(req.headers.cookie.match(/(?:^|; *)ht=([a-f0-9]{64})/)[1],stay)
    }
    return send(view())
   }
   if(req.method==='GET'&&key.startsWith('/look/')){
    check(look?.holds(req.headers.cookie),'Missing',404)
    check(look.picture(from(req),req.headers.cookie),'Try again a little later.',429)
    const data=look.photo(without(),key);check(data,'Missing',404)
    res.setHeader('Content-Type','image/jpeg');return res.end(data)
   }
   if(req.method==='GET'&&key.startsWith('/records/')){
    const song=m?.profile.name&&gossip.file(key,group?.scenery);check(song,'Missing',404);return sendSong(req,res,song)
   }
   if(req.method==='GET'&&key.startsWith('/concert/')){
    check(m?.profile.name,'Missing',404)
    if(key==='/concert/song.m4a'){const song=concerts.song();check(song,'Missing',404);return sendSong(req,res,song)}
    const score=key==='/concert/score'&&concerts.score();check(score,'Missing',404);return send(score)
   }
   if(req.method==='GET'&&key.startsWith('/photo/')){
    const person=without(m).members.find(x=>!x.disabled&&x.id===key.slice(7))
    const kept=m&&person?.profile.name&&!person.photo&&!person.noPhoto&&group?.scenery?.photoFor?.(person)
    if(kept){res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'private, max-age=604800'});return res.end(kept.data)}
    check(m&&person?.profile.name&&person.photo,'That picture isn’t here any more.',404)
    res.writeHead(200,{'Content-Type':'image/jpeg'});return res.end(Buffer.from(person.photo.split(',')[1],'base64'))
   }
   // Someone followed an old or mistyped address. Take them to the town.
   if(req.method==='GET'&&(req.headers.accept||'').includes('text/html')){res.writeHead(302,{Location:'/'});return res.end()}
   if(key==='/sms'&&req.method==='POST'&&group?.phone?.ready){
    let body=''
    for await(const chunk of req){body+=chunk;check(body.length<9000,'Too long.',413)}
    group.phone.inbound(body,req.headers['x-twilio-signature'])
    res.writeHead(200,{'Content-Type':'text/xml'});return res.end('<Response/>')
   }
   check(key==='/api'&&req.method==='POST','Missing',404)
   check(req.headers.origin===(viaPhone?rehearsal.phoneOrigin:url)&&req.headers['content-type']==='application/json','Open the town at its usual address and try again.',403)
   let size=0,parts=[]
   for await(const chunk of req){size+=chunk.length;check(size<limit,'That picture is too big. Try a smaller one.',413);parts.push(chunk)}
   const b=JSON.parse(Buffer.concat(parts))
   if(b.op==='logout'){
    logins.prepare('DELETE FROM sessions WHERE token=?').run(token);cookie('',0);return send({demo})
   }
   if(look&&b.op==='look'){
    check(look.list(from(req)),'The town is busy. Try again a little later.',429)
    const pass=look.pass()
    res.setHeader('Set-Cookie','look='+pass.value+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+pass.stay+'; Secure')
    return send(look.view(without(),group.scenery))
   }
   // Opens an account on this device.
   const enter=actor=>{
    // A phone and a computer can both stay signed in, up to ten devices.
    if(archive)logins.prepare('DELETE FROM sessions WHERE expires<? OR member=? AND token NOT IN (SELECT token FROM sessions WHERE member=? ORDER BY expires DESC LIMIT 9)').run(Date.now(),actor.id,actor.id)
    else if(guestMail)db.prepare('DELETE FROM sessions WHERE member=?').run(actor.id)
    const k=randomBytes(32).toString('hex')
    logins.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(k),actor.id,Date.now()+stay*1000)
    m=actor;cookie(k,stay);return send(view())
   }
   if(group?.phone&&/^(phone[A-Z]\w*|texts|textZone)$/.test(b.op)){
    const r=await group.phone.handle(b,{m,rate,mail:mailRoom,from:from(req)||String(req.socket.remoteAddress)})
    // Saved at once, so a restart halfway through joining doesn't cost them a second text.
    if(r.enter){const next=copy(),actor=enrol(next,r.enter,group.scenery);save(next);state=next;await kept();return enter(actor)}
    if(m)m=state.members.find(p=>p.id===m.id)
    return send(r.send||view())
   }
   // Someone who already joined can sign in without the group link.
   const joined=email=>{const id=group.idOf(email);return !!id&&state.members.some(x=>!x.disabled&&x.phone===id)}
   // One network gets a share of the emails and of the guesses, never all of them, and only
   // part of any one address's codes. Roomy enough for a party on one Wi-Fi.
   const visitor=from(req)||String(req.socket.remoteAddress)
   const mayMail=email=>{rate('mail-pair:'+visitor+' '+email,6,86400000);rate('open-day:'+email,10,86400000)}
   if(group&&emailEnabled&&!m&&b.op==='join')rate('join-from:'+visitor,100,3600000)
   if(group&&emailEnabled&&b.op==='mailCode'&&!m&&b.invite==null){
    const email=group.normalize(b.email)
    // Visible limits are per address and the same for everyone. Only real emails count towards the daily totals.
    rate('open-code:'+email,3,600000)
    mayMail(email)
    check(!mailRoom.over,outOfMail,503)
    const ticket=randomBytes(16).toString('hex')
    // The reply never waits for the email, so neither its words nor its speed show who lives here.
    if(joined(email))void(async()=>{rate('open-from:'+visitor,50,86400000);mailRoom.take();await group.start(email,ticket)})().catch(()=>console.warn('A sign-in email was not sent.'))
    return send({ok:true,ticket})
   }
   if(group&&emailEnabled&&b.op==='mailCode'){
    check(!m&&invites.has(b.invite),'Reopen your group link.',403)
    const email=group.normalize(b.email)
    rate('code:'+email,3,600000)
    // The same daily count as signing in without the link, so using both ways gives no extra guesses.
    mayMail(email)
    rate('mail-from:'+visitor,60,3600000)
    rate('mail-from-day:'+visitor,100,86400000)
    rate('group-codes',100,600000)
    try{rate('group-signins',180,86400000)}catch{check(false,outOfMail,503)}
    await group.start(email)
    return send({ok:true})
   }
   if(invites&&b.op==='join'){
    if(group&&emailEnabled&&!m&&b.invite==null)check(/^[a-f0-9]{32}$/.test(b.ticket)&&joined(b.email),'Check the code or request a new one.',403)
    else check(!m&&typeof b.invite==='string'&&invites.has(b.invite),'That invite is unavailable. Return in the original browser or ask for a new link.',403)
    if(group&&!emailEnabled)rate('guest-joins',60,600000)
    const guest=group?group.claim({email:b.email,code:b.code,ticket:b.invite==null?b.ticket:''}):guestMail?.claim(b.invite)
    const next=copy(),actor=enrol(next,guest||'guest-'+randomBytes(16).toString('hex'),group?.scenery)
    // Saved at once, so a restart halfway through joining doesn't sign them out.
    save(next);state=next;await kept()
    if(!group)invites.delete(b.invite)
    return enter(actor)
   }
   if(b.op==='code'||b.op==='login'){
    check(!invites,'Open your invite link.',403)
    const phone=digits(b.phone),start=b.op==='code'
    check(/^\+[1-9]\d{7,14}$/.test(phone),'Check your country and mobile number.')
    rate(b.op+phone,start?4:8,600000)
    rate('requests',500,3600000)
    if(rehearsal){
     if(start){
      rate('phone-test',6,600000)
      await rehearsal.code(phone,!viaPhone||ownerDevice)
      return send({practice:true})
     }
     await rehearsal.verify(phone,b.code,b.introTexts)
     m=state.members.find(x=>x.id===rehearsal.homeId)
     for(const person of state.members)person.prefs.chat=person.prefs.intro=person.prefs.talk=person.prefs.match=rehearsal.alerts
     state.version++
    }else{
    const ok=phones.includes(phone)
    if(start){
     if(ok&&!demo)await transport(verify+'Verifications',{To:phone,Channel:'sms'})
     return send({demo})
    }
    check(ok&&/^\d{6}$/.test(b.code)&&(demo?b.code==='123456':(await transport(verify+'VerificationCheck',{To:phone,Code:b.code})).status==='approved'),'Check your code and approved phone number.',401)
    check(access().includes(phone),'Access unavailable.',403)
    m=enrol(state,phone);save(state)
    if(!demo&&b.introTexts===true){
     const next=copy(),actor=next.members.find(p=>p.id===m.id)
     actor.prefs.chat=actor.prefs.intro=actor.prefs.talk=actor.prefs.match=true
     next.version++;save(next);state=next;m=actor
    }
    }
    const k=randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sessions WHERE expires<? OR token=?').run(Date.now(),token)
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(k),m.id,Date.now()+(rehearsal?8*3600000:30*86400000))
    cookie(k,rehearsal?8*3600:30*86400);return send(view())
   }
   check(m,'Please sign in again.',401)
   // Every save writes the whole town, so one page can't keep it busy.
   rate('posts:'+m.id,600,600000)
   if(invites&&!emailEnabled)check(b.op!=='prefs','In-town updates only.',403)
   if(group?.scenery?.choose&&['characterSearch','characterPreview'].includes(b.op)){
    rate('characters:'+m.id,120,60000)
    if(b.op==='characterSearch')return send(group.scenery.search(state,m,b))
    const {name,style,house}=group.scenery.choose(state,m,b.choice)
    return send({name,style,house})
   }
   if(['alertSeen','alertAnswer'].includes(b.op)){
    check(group?.phone?.ready&&m.profile.name,'Refresh this page and try again.')
    const next=copy(),actor=next.members.find(p=>p.id===m.id)
    countAlerts(next,actor,b,group.phone.mine(m.phone))
    save(next,b.op==='alertSeen');state=next;m=actor
    if(b.op!=='alertSeen')await kept()
    return send(view())
   }
   if(b.op==='earlier')return send(earlierDesigns(m))
   if(b.op==='giftShelf')return send({categories,gifts:[...originals,...onShelf(state)]})
   if(b.op==='addGift')rate('gifts:'+m.id,20,3600000)
   if(b.op==='avatarPreview'||b.op==='giftPreview'){
    if(b.op==='giftPreview')check(m.profile.name,'Finish joining first, then make gifts.')
    check(interpret,'AI preview is off. Use the design controls.',503)
    rate('avatar:'+m.id,12,600000)
    // The town shares a daily number of drawings. Nobody can use all of them.
    if(group){rate('avatar-day:'+m.id,25,86400000);rate('avatar-from:'+visitor,50,86400000)}
    rate('avatar:town',120,3600000)
    if(b.op==='giftPreview'){
     if(group)rate('gift-day:'+m.id,8,86400000)
     const design=giftDesign(await interpret(b.description,'gift'))
     check(design,'Try a shorter description with one main object.')
     return send({design})
    }
    return send({patch:await interpret(b.description,b.mode==='house'?'house':'avatar')})
   }
   const next=copy(),actor=next.members.find(p=>p.id===m.id)
   if(emailEnabled&&b.op==='profile'&&!m.profile.name&&b.emailAlerts===true){
    actor.prefs={chat:true,talk:true,match:true,intro:true}
   }
   // Nothing awaits between this clone and the save below, so of two people
   // finishing at once the second always sees the first one's claim.
   if(b.op==='profile'&&b.character){
    check(group?.scenery?.choose,'Reopen the group link.')
    const record=group.scenery.choose(next,actor,b.character)
    if(actor.character!==record.sourceKey){
     const {name,style,house}=actor.profile
     actor.claim={at:Date.now(),before:name?{name,style,house}:null}
     actor.character=record.sourceKey
    }
    // A character that sat out the town's make-believe romance starts that way
    // as a member too, unless they answered the question themselves while joining.
    // They can change it on their profile.
    if(record.noRomance===true&&!actor.profile.name&&b.profile&&typeof b.profile.noRomance!=='boolean')b.profile={...b.profile,noRomance:true}
   }else if(b.op==='profile'&&!actor.profile.name&&group?.emailEnabled&&group.preview(actor.phone)){
    actor.claim={at:Date.now(),before:null}
    if(group.preview(actor.phone).noRomance===true&&b.profile&&typeof b.profile.noRomance!=='boolean')b.profile={...b.profile,noRomance:true}
   }
   const events=change(next,actor,b,undefined,group?.scenery)
   // A 3D gift is much bigger than an emblem, and may not have come from Claude. Only ones that go on the shelf count.
   if(b.op==='addGift'&&next.gifts[0].model)rate('gift-add:'+m.id,8,86400000)
   const small=b.op==='moment'||b.op==='seen'
   save(next,small);state=next;m=actor
   if(!small)await kept()
   if(rehearsal&&events.length){
    await deliver(events)
    m=state.members.find(x=>x.id===m.id)
    return send(view())
   }
   send(b.op==='addGift'?{added:next.gifts[0]}:view());void deliver(events)
  }catch(e){send({error:e.status?e.message:'That didn’t work. Please try again.'},e.status||400)}
 })
 server.on('close',()=>{clearInterval(tick);clearInterval(texts);sky?.stop?.();flush();process.off('exit',flush);db.close();archive?.close()})
 return server
}
if(fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const demo=process.argv.includes('--demo'),port=Number(env.PORT||4207)
 const dir=env.TOWN_DATA||homedir()+'/.homie-town'
 if(!demo)mkdirSync(dir,{mode:0o700,recursive:true})
 const path=demo?':memory:':dir+'/town.sqlite'
 createTown({demo,port,path,origin:env.TOWN_ORIGIN}).listen(port,'127.0.0.1',()=>console.log('Homies Town · '+(demo?'fictional demo':'members')+' · http://127.0.0.1:'+port))
}
