// Host only. Signing in with a phone number, and texts for members who ask for them.
// Off until a provider is connected. Then:
//  - a number that is on the owner's list opens that friend's own character
//  - any other number can join with the group link and find their character by name, like email
//  - nobody is told whether a number is on the list before proving it is theirs
// The town keeps a keyed fingerprint of each member's number, plus the number itself
// sealed with the same key so it can be texted. The key is a server secret, never in the save.
import {createHmac,createHash,createCipheriv,createDecipheriv,randomBytes,timingSafeEqual} from 'node:crypto'
import {check} from './Shared Town/town.mjs'
import {numberInfo} from './Shared Town/phone.mjs'
import {daily,outOfTexts,outOfMail} from './Shared Town/daily.mjs'
import {textKinds,cleanKinds,compose,dueText,quiet,welcome,zoneOk} from './Shared Town/texts.mjs'
// Without the key a fingerprint can't be turned back into a number.
export const markOf=(key,number)=>createHmac('sha256',key).update('homies-phone:'+number).digest('base64url').slice(0,22)
const ten=600000,day=86400000,perTown=300,token=()=>randomBytes(16).toString('hex')
const wrong='Check the code or request a new one.'
export function phoneDesk({db,secret,marks='',authToken='',origin,now=Date.now,pause=ms=>new Promise(r=>setTimeout(r,ms)),slowest=2500,log=console.warn,perDay=200}){
 check(/^[\w+/=-]{40,}$/.test(secret||''),'The phone key is missing.')
 const lock=createHash('sha256').update('seal:'+secret).digest(),mark=n=>markOf(secret,n)
 const known=new Map(marks.split(',').filter(Boolean).map(v=>v.split('=')))
 db.exec('CREATE TABLE IF NOT EXISTS phones(mark TEXT PRIMARY KEY NOT NULL,id TEXT NOT NULL,sealed TEXT NOT NULL,texts TEXT,at INTEGER NOT NULL)')
 const seal=n=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',lock,iv),body=Buffer.concat([c.update(n),c.final()]);return Buffer.concat([iv,c.getAuthTag(),body]).toString('base64')}
 const unseal=v=>{const b=Buffer.from(v,'base64'),d=createDecipheriv('aes-256-gcm',lock,b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return d.update(b.subarray(28),null,'utf8')+d.final('utf8')}
 const byMark=db.prepare('SELECT * FROM phones WHERE mark=?'),byId=db.prepare('SELECT * FROM phones WHERE id=? ORDER BY at DESC')
 const insert=db.prepare('INSERT INTO phones VALUES(?,?,?,NULL,?)'),setTexts=db.prepare('UPDATE phones SET texts=? WHERE mark=?'),drop=db.prepare('DELETE FROM phones WHERE id=?')
 const texting=db.prepare('SELECT texts FROM phones WHERE texts IS NOT NULL')
 const row=id=>byId.get(id),prefs=r=>r?.texts?JSON.parse(r.texts):{}
 const saveTexts=(r,t)=>{setTexts.run(JSON.stringify(t),r.mark);r.texts=JSON.stringify(t)}
 const codes=new Map(),proofs=new Map(),active=new Map()
 // Sign-in texts for the whole town, and the part of them that new numbers may use.
 const textRoom=daily(perDay,{now}),newRoom=daily(120,{now})
 let sender=null,book=null,busy=false,mailRoom=daily(100,{now})
 const sweep=()=>{for(const m of [codes,proofs])for(const [k,v] of m)if(v.expires<=now())m.delete(k)}
 const member=id=>book.world().members.find(p=>p.phone===id)
 // An account a number opened by itself that nobody has moved into: no name, no email, no character of its own.
 // Without a member at all, the server stopped halfway through link().
 const empty=id=>{const p=member(id);return !book.emailOf(id)&&(!p||!p.disabled&&!p.profile.name&&!p.character)}
 // Finished members who joined by email and have no number yet, so a number might be theirs.
 const byMail=()=>book.world().members.filter(p=>!p.disabled&&p.profile.name&&book.emailOf(p.phone)&&!row(p.phone))
 const onList=k=>{const r=known.has(k)?book.scenery?.record(known.get(k)):undefined;return r&&!r.off&&r.claim!==false?r:undefined}
 // Used for joining, adding a number and matching, so the rules can't drift apart.
 // Whoever calls this has proved the number is theirs, and is signed in or proved the account's inbox.
 // One number per member. A new one replaces the old, and asks again before texting it.
 function link(number,id){
  const m=mark(number),r=byMark.get(m)
  if(r?.id===id)return
  if(r){
   check(empty(r.id),'That number already opens another account.',409)
   // Gone together with its hold on the character. If this stops here, the number just opens an empty account again.
   book.correct(s=>{s.members=s.members.filter(p=>p.phone!==r.id);return {account:r.id}})
   drop.run(r.id)
  }
  const old=row(id),{kinds,zone,on,sent}=prefs(old)
  db.exec('BEGIN IMMEDIATE')
  try{
   drop.run(id);insert.run(m,id,seal(number),now())
   if(old?.texts)setTexts.run(JSON.stringify({kinds,zone,sent,on:false,...(on?{moved:true}:{})}),m)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  // The owner's list says which friend this is. If nobody has that character, it is theirs, so they
  // aren't in town twice. How they look and what they wrote stay as they are.
  const record=onList(m),p=member(id)
  if(record&&p?.profile.name&&!p.character&&!book.preview(id)&&!book.scenery.holder(book.world(),record))book.correct(s=>{
   const me=s.members.find(x=>x.phone===id),{name,style,house}=me.profile
   me.claim={at:now(),before:structuredClone({name,style,house})};me.character=record.sourceKey
   // As when claiming while joining. They can change it on their profile.
   if(record.noRomance===true)me.profile.noRomance=true
   return {account:id}
  })
 }
 const hint=email=>{const [a,b]=email.split('@');return a[0]+'•••@'+b[0]+'•••'+b.slice(b.lastIndexOf('.'))}
 function read(b){
  const info=numberInfo(b.phone,typeof b.country==='string'?b.country:'US')
  check(info,'Check your country and mobile number.')
  return info
 }
 // The reply never waits for the text, so neither its words nor its speed show who is known.
 function sendCode(info,rate,mayText,linked=false){
  sweep()
  const m=mark(info.number)
  rate('phone-code:'+m,3,ten);rate('phone-day:'+m,8,day)
  check(!textRoom.over,outOfTexts,503)
  const ticket=token(),slot=m+ticket,item={expires:now()+ten,tries:5}
  // Every limit that depends on who is known is checked after the reply, never in it.
  const may=mayText(m)
  if(may){
   codes.set(slot,item)
   void(async()=>{if(linked)try{newRoom.take()}catch(e){if(may==='new')throw e}textRoom.take();item.id=await sender.start(info.number)})().catch(e=>{codes.delete(slot);log('A sign-in text was not sent.'+(e.code?' '+e.code:''))})
  }
  return ticket
 }
 async function prove(number,b){
  const began=now(),slot=mark(number)+(typeof b.ticket==='string'?b.ticket:''),item=codes.get(slot)
  let ok=false
  if(item?.id&&item.expires>now()&&/^\d{6}$/.test(b.code)&&item.tries-->0)try{ok=await sender.checkCode(item.id,b.code)}catch{}
  if(!ok){
   // Every wrong answer takes the same time, whether or not a text was ever sent.
   await pause(Math.max(0,slowest-(now()-began)))
   check(false,wrong,403)
  }
  // Two requests racing with the same code: only one may use it.
  check(codes.delete(slot),wrong,403)
 }
 const proof=(number,more={})=>{sweep();const k=token();proofs.set(k,{number,expires:now()+ten*1.5,...more});return k}
 const proved=b=>{const p=typeof b.proof==='string'&&proofs.get(b.proof);check(p&&p.expires>now(),'That took a little too long. Start again with your number.',403);return p}
 const invited=b=>{if(b.invite==null)return false;check(typeof b.invite==='string'&&book.invites.has(b.invite),'Reopen your group link.',403);return true}
 const api={
  get ready(){return !!sender},
  get textsReady(){return !!sender?.send},
  attach(b){book=b},
  connect(adapter){sender=adapter},
  has:id=>!!row(id),
  listed:id=>{const r=row(id);return !!r&&known.has(r.mark)},
  // For the host's page: the friend this member's number belongs to.
  friend(id){const r=row(id);return r&&known.has(r.mark)?book.scenery?.record(known.get(r.mark))?.name||'':''},
  active:id=>{active.set(id,now())},
  // What a member sees about their own number. Nobody else is sent any of it.
  mine(id){
   if(!sender)return
   const r=row(id),t=prefs(r)
   return {...(r&&empty(id)&&byMail().length?{joinedBefore:true}:{}),number:r?'•••• '+unseal(r.sealed).slice(-4):'',canRemove:!!r&&!!book.emailOf(id),email:!!book.emailOf(id),
    ...(sender.send||sender.soon?{texts:{...(sender.send?{}:{soon:true}),on:!!t.on&&!t.stopped,stopped:!!t.stopped,moved:!!t.moved,zone:t.zone||'',kinds:t.kinds||Object.keys(textKinds).filter(k=>textKinds[k].on),choices:Object.entries(textKinds).map(([id,k])=>[id,k.label])}}:{})}
  },
  // Returns {enter:id} to open an account, or {send:value} to answer.
  async handle(b,{m,rate,from='',mail}){
   if(mail)mailRoom=mail // The same day's emails as the sign-in page uses.
   check(sender,'Phone sign-in is off.',404)
   // These three carry a proof, so they work the same for someone inside an empty account.
   if(m&&!(b.proof&&['phoneNew','phoneEmail','phoneLink'].includes(b.op)))return signedIn(b,m,rate)
   // Per address first, so one stranger can't use up everyone's share. Roomy enough for a party on one Wi-Fi.
   // Texts and the steps after them count separately, or a party's codes would use up the tries needed to enter them.
   if(b.op==='phoneCode')rate('phone-from:'+from,80,3600000)
   else rate('phone-steps:'+from,240,3600000)
   rate('phone-requests',3000,3600000)
   if(b.op==='phoneCode'){
    const linked=invited(b),info=read(b)
    return {send:{ok:true,...(linked&&newRoom.over?{low:true}:{}),ticket:sendCode(info,rate,k=>{
     if(byMark.get(k)||known.has(k))return true
     // New numbers need the link. Outside the US and Canada they join by email, which stops costly fraud.
     if(!linked||!['US','CA'].includes(info.country))return false
     return 'new'
    },linked&&['US','CA'].includes(info.country))}}
   }
   if(b.op==='phoneJoin'){
    const linked=invited(b),{number}=read(b)
    await prove(number,b)
    const k=mark(number),mine=byMark.get(k)
    if(mine&&!empty(mine.id))return {enter:mine.id}
    // Read after the check, because someone may have claimed them meanwhile.
    const record=onList(k),holder=record&&book.scenery.holder(book.world(),record),ask=more=>({send:{need:'account',proof:proof(number,{start:true,mine:mine?.id,...more}),canStart:true,hint:''}})
    if(holder&&holder!==mine?.id){
     // Someone is already here as this friend. A number alone never opens an account that is in use.
     // Only the inbox they joined with can connect the two.
     const email=book.emailOf(holder)
     if(!mine||email&&!row(holder)){const r=ask({holder});Object.assign(r.send,{taken:true,hint:email?hint(email):''});return r}
    }else if(record&&byMail().some(p=>book.scenery.sameFirst(p,record)))return ask({record:holder?undefined:record}) // Someone with this first name joined by email. It doesn't say who.
    if(mine)return {enter:mine.id}
    if(record){const id=book.addPhone(record);link(number,id);return {enter:id}}
    return {send:{need:'account',proof:proof(number,{start:linked}),canStart:linked,hint:''}}
   }
   if(b.op==='phoneNew'){
    const p=proved(b)
    check(p.start,'New here? Open the link in your group chat to join.',403)
    const old=byMark.get(mark(p.number))
    if(old&&old.id===p.mine){proofs.delete(b.proof);return {enter:old.id}}
    check(!old,'That number already opens an account. Sign in again.',409)
    proofs.delete(b.proof)
    // Unless someone claimed the character while they were deciding.
    const id=book.addPhone(p.record&&!book.scenery.holder(book.world(),p.record)?p.record:undefined);link(p.number,id);return {enter:id}
   }
   if(b.op==='phoneEmail'){
    const p=proved(b),holder=b.email?book.idOf(b.email):p.holder,ticket=token()
    const email=b.email?book.normalize(b.email):p.holder&&book.emailOf(p.holder)
    check(email,'Enter the email you joined with.')
    // The same share per visitor as the email screen, so nobody can use up a friend's codes.
    rate('mail-pair:'+from+' '+email,6,day)
    rate('open-code:'+email,3,ten);rate('open-day:'+email,10,day)
    check(!mailRoom.over,outOfMail,503)
    p.email=email;p.ticket=ticket
    if(holder&&book.world().members.some(x=>!x.disabled&&x.phone===holder))void(async()=>{rate('open-from:'+from,50,day);mailRoom.take();await book.start(email,ticket)})().catch(()=>log('A sign-in email was not sent.'))
    return {send:{ok:true}}
   }
   if(b.op==='phoneLink'){
    const p=proved(b),id=p.email&&book.idOf(p.email)
    check(id&&p.ticket&&book.world().members.some(x=>!x.disabled&&x.phone===id),wrong,403)
    check(book.claim({email:p.email,code:b.code,ticket:p.ticket})===id,wrong,403)
    link(p.number,id);proofs.delete(b.proof)
    return {enter:id}
   }
   check(false,'Please sign in again.',401)
  },
  // STOP and START arrive here. The provider also blocks the number itself.
  inbound(body,signature){
   const f=new URLSearchParams(body),sorted=[...f].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
   const want=createHmac('sha1',authToken).update(origin+'/sms'+sorted.map(([k,v])=>k+v).join('')).digest(),got=Buffer.from(String(signature||''),'base64')
   check(authToken&&got.length===want.length&&timingSafeEqual(got,want),'Not allowed.',403)
   const r=byMark.get(mark(f.get('From')||''))
   if(!r)return
   const word=(f.get('OptOutType')||f.get('Body')||'').trim().toUpperCase(),t=prefs(r)
   if(/^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT|REVOKE|OPTOUT)[.!]?$/.test(word))saveTexts(r,{...t,stopped:true})
   // START only undoes a STOP. It never signs up someone who hadn't asked for texts.
   else if(/^(START|UNSTOP)[.!]?$/.test(word)&&t.stopped)saveTexts(r,{...t,stopped:false,at:now()})
  },
  // Runs every half minute. Marked before sending, so a crash can skip a text but never repeat one.
  // Each member is texted only about people they can see in town.
  async tick(all,seenBy=()=>all){
   if(!sender?.send||busy)return 0
   busy=true
   let n=0
   // A ceiling for the whole town, counted from the save so a restart can't reset it.
   let today=texting.all().reduce((k,r)=>k+(prefs(r).sent||[]).filter(at=>now()-at<day).length,0)
   try{
    for(const m of all.members){
     const state=seenBy(m)
     if(m.disabled||!m.profile.name)continue
     const r=row(m.phone),t=prefs(r)
     if(!t.on||t.stopped)continue
     if(today>=perTown)break
     // Said yes before the carriers approved the number: the confirmation goes first, in daytime.
     if(t.hello){
      if(quiet(now(),t.zone))continue
      saveTexts(r,{...t,hello:undefined,at:now(),through:now(),sent:[now()]})
      await post(r,welcome);n++;today++;continue
     }
     const due=dueText(state,m,t,now(),active.get(m.phone)||0)
     if(!due)continue
     t.through=due.through
     if(due.events.length)t.sent=[...(t.sent||[]).filter(at=>now()-at<day),now()]
     saveTexts(r,t)
     if(!due.events.length)continue
     await post(r,compose(due.events,id=>state.members.find(p=>p.id===id)?.profile.name,origin));n++;today++
    }
   }finally{busy=false}
   return n
  }
 }
 async function post(r,text){
  try{await sender.send(unseal(r.sealed),text)}
  catch(e){
   if(e.code===21610)saveTexts(r,{...prefs(row(r.id)),stopped:true})
   log('A text was not sent. The town inbox has it.'+(e.code?' '+e.code:''))
  }
 }
 async function signedIn(b,m,rate){
  const id=m.phone
  // Their number opened an empty account, but they already live here by email.
  if(b.op==='phoneAgain'){
   check(row(id)&&empty(id),'You’re already in town.',409)
   rate('phone-again:'+id,20,ten)
   return {send:{proof:proof(unseal(row(id).sealed),{start:true,mine:id})}}
  }
  if(b.op==='phoneAdd'){
   const info=read(b)
   check(['US','CA'].includes(info.country),'For now, only US and Canadian numbers can be added.')
   rate('phone-add:'+id,6,day)
   return {send:{ok:true,ticket:sendCode(info,rate,()=>true)}}
  }
  if(b.op==='phoneAddCheck'){
   const {number}=read(b)
   await prove(number,b)
   const r=byMark.get(mark(number))
   if(r?.id!==id)link(number,id)
   return {view:true}
  }
  // A way back in for someone who loses their phone.
  if(b.op==='phoneMail'){
   check(!book.emailOf(id),'You already have an email here.')
   const email=book.normalize(b.email),ticket=token()
   rate('phone-mail:'+id,5,day);rate('open-code:'+email,3,ten);rate('open-day:'+email,10,day);check(!mailRoom.over,outOfMail,503);mailRoom.take()
   await book.start(email,ticket)
   return {send:{ok:true,ticket}}
  }
  if(b.op==='phoneMailCheck'){book.addEmail(id,{email:b.email,code:b.code,ticket:typeof b.ticket==='string'?b.ticket:''});return {view:true}}
  if(b.op==='phoneOff'){
   check(book.emailOf(id),'This number is how you sign in, so it has to stay.')
   drop.run(id);return {view:true}
  }
  if(b.op==='texts'){
   check(sender.send||sender.soon,'Texts are off for now.',404)
   const r=row(id);check(r,'Add your phone number first.')
   const t=prefs(r)
   if(b.on!==true){saveTexts(r,{...t,moved:undefined,on:false});return {view:true}}
   const kinds=cleanKinds(b.kinds);check(kinds.length,'Choose at least one kind of text.')
   check(!t.stopped,'You replied STOP. Reply START to the last Homies Town text, then try again.',409)
   const fresh=!t.on
   if(fresh)rate('texts-on:'+id,3,day)
   saveTexts(r,{...t,moved:undefined,on:true,kinds,zone:zoneOk(b.zone)?b.zone:t.zone||'America/New_York',...(fresh?{at:now(),through:now(),hello:sender.send?undefined:true}:{})})
   if(fresh&&sender.send)void post(r,welcome)
   return {view:true}
  }
  if(b.op==='textZone'){
   const r=row(id),t=prefs(r)
   if(t.on&&zoneOk(b.zone)&&b.zone!==t.zone)saveTexts(r,{...t,zone:b.zone})
   return {send:{ok:true}}
  }
  check(false,'Refresh this page and try again.')
 }
 return api
}
// Connects the desk to the provider in the background, so the town opens even if the
// provider is away. Texts start by themselves once the carriers approve the registration.
export function phoneSwitch({book,db,origin,sid,token,verifySid,serviceSid='',secret,marks='',connect,wait=60000,recheck=3600000,log=console.log}){
 const desk=phoneDesk({db,secret,marks,authToken:token,origin});desk.attach(book)
 const again=(f,ms)=>setTimeout(f,ms).unref()
 async function texts(a){
  let ok=false
  try{ok=await a.approved()}catch{}
  if(ok){desk.connect(a);log('Texts are on.')}
  else again(()=>texts(a),recheck)
 }
 async function open(){
  try{
   connect??=(await import('./Shared Town/twilio.mjs')).connectTwilio
   const a=await connect({sid,token,verifySid,serviceSid})
   // A free trial can only text its owner, so friends would be stuck.
   if(a.trial)return log('Phone sign-in is off: the Twilio account is still a free trial.')
   desk.connect({start:a.start,checkCode:a.checkCode,soon:!!a.send});log('Phone sign-in is on.')
   if(a.send)void texts(a)
  }catch(e){log('Phone sign-in is waiting: '+(e.status?e.message:'no answer'));again(open,wait)}
 }
 void open()
 return desk
}
