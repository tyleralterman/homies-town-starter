// Host only. Nothing here is bundled with the web app.
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {randomBytes,randomInt} from 'node:crypto'
import {privateCandidates} from './Email invitations.mjs'
import {check} from './Shared Town/town.mjs'
const key=()=>randomBytes(24).toString('base64url')
function normalize(value){
 const address=typeof value==='string'?value.trim().toLowerCase():''
 check(address.length<=254&&/^[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(address),'Enter a valid email address.')
 return address
}
async function gmail(user,password){
 user=normalize(user)
 const pass=password.replace(/\s/g,'')
 check(/^[a-zA-Z0-9]{16}$/.test(pass),'Use the 16-character Google app password, never your normal password.')
 const mailer=createRequire(new URL('./Shared Town/package.json',import.meta.url))('nodemailer')
 const smtp=mailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,disableFileAccess:true,disableUrlAccess:true})
 try{await smtp.verify()}catch{check(false,'Couldn’t connect to Gmail. Check the address, app password and internet connection.')}
 return async(to,subject,text)=>{await smtp.sendMail({from:{name:'Homies Town',address:user},to,subject,text})}
}
export function groupBook(origin,send,now=Date.now,archive=null,invite=''){
 if(archive&&!send)throw Error("Only verified accounts can use a saved town.")
 const ticket=invite||key(),members=new Map(archive?.accounts()||[]),byEmail=new Map([...members].map(([id,m])=>[m.email,id])),codes=new Map()
 // What a claimed character brings along. One place, so email and phone accounts follow the same rules.
 const draftOf=r=>({name:r.name,tags:r.tags,style:r.style,house:r.house,...(r.noRomance===true?{noRomance:true}:{}),...(r.sourceKey?{sourceKey:r.sourceKey}:{})})
 function bind(email,record){
  email=normalize(email)
  check(!byEmail.has(email)&&!members.has(record.id),'That address or character is already in use.')
  const owner=this.scenery?.holder?.(this.world?.()||{members:[]},record)
  check(!owner,'Someone already has that character. Use Fix a character claim below.')
  const draft=draftOf(record)
  archive?.add(record.id,{email,draft})
  members.set(record.id,{email,draft})
  byEmail.set(email,record.id)
 }
 function used(email,code,ticket){
  const slot=email+' '+ticket,item=codes.get(slot)
  check(item&&item.expires>now()&&(item.tries--) > 0&&item.code===code,'Check the code or request a new one.',403)
  codes.delete(slot)
 }
 return {group:true,archive,emailEnabled:!!send,invites:new Set([ticket]),link:origin+'/#join/'+ticket,normalize,bind,
  // A ticket ties a code to the browser that asked, so a stranger can't cancel or use up someone else's code.
  async start(address,ticket=''){
   const email=normalize(address),slot=email+' '+ticket
   for(const [e,c] of codes)if(c.expires<=now())codes.delete(e)
   const item={code:String(randomInt(100000,1000000)),expires:now()+600000,tries:5}
   codes.set(slot,item)
   try{await send(email,'Your Homies Town code','Your sign-in code is '+item.code+'. It expires in ten minutes.\n\nEnter it only in Homies Town. If you didn’t request a code, ignore this email.')}
   catch{if(codes.get(slot)===item)codes.delete(slot);check(false,'Email is unavailable. Try again later.',503)}
  },
  // An account made with a phone number has a label instead of an email. It can never be typed as an address.
  addPhone(record){
   const draft=record&&draftOf(record),id=key(),email='phone:'+id
   archive?.add(id,{email,...(draft?{draft}:{})})
   members.set(id,{email,...(draft?{draft}:{})})
   return id
  },
  // A phone member proves an inbox, so they can still get in without their phone.
  addEmail(id,{email,code,ticket}){
   email=normalize(email);used(email,code,ticket)
   check(!byEmail.has(email),'That email already opens another account.',409)
   check(members.get(id)?.email.startsWith('phone:'),'You already have an email here.')
   archive?.email(id,email)
   members.set(id,{...members.get(id),email});byEmail.set(email,id)
  },
  emailOf:id=>{const v=members.get(id)?.email||'';return v.startsWith('phone:')?'':v},
  // Which account an address belongs to, if any. For the server only.
  idOf:email=>byEmail.get(normalize(email)),
  claim({email,code,ticket=''}){
   if(!send)return key()
   email=normalize(email)
   used(email,code,ticket)
   if(!byEmail.has(email)){
    const id=key()
    archive?.add(id,{email})
    members.set(id,{email});byEmail.set(email,id)
   }
   return byEmail.get(email)
  },
  // The source key stays on the Mac.
  preview(id){
   const draft=members.get(id)?.draft
   if(!draft)return
   const {sourceKey,...visible}=draft
   return visible
  },
  accounts(){return [...members]},
  redraft(id,draft){
   const m=members.get(id)
   if(!m)return
   if(draft)m.draft=structuredClone(draft)
   else delete m.draft
  },
  async notify(id,type,url){
   const member=members.get(id)
   const title={chat:'You have a reply',wassup:'A friend says wassup',intro:'Someone introduced you',gift:'Someone left you a present',prank:'Someone played a prank on you'}[type]
   if(!member||member.email.startsWith('phone:')||url!==origin||!title)return
   if(type==='chat'&&member.lastChat&&now()-member.lastChat<600000)return
   if(type==='chat')member.lastChat=now()
   await send(member.email,title+' in Homies Town',title+'.\n\nOpen your town inbox: '+origin+'/#inbox\n\nIf it asks, sign in with this email address.\n\nTo change which emails you get, open your inbox and choose Email alerts.')
  }
 }
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export function controlPanel(launch,records=privateCandidates,connect=gmail,stop,saved=null){
 const csrf=key(),nonce=key(),matches=[]
 let busy=false,book,candidates=[],notice=''
 async function open(user,password){
  const send=await connect(user,password)
  candidates=records()
  book=await launch(send)
 }
 const server=createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  if(req.headers.host!==host||req.url!=='/'||!['GET','POST'].includes(req.method)){res.writeHead(403);return res.end()}
  let error=''
  if(req.method==='POST'){
   if(req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
   let body=''
   for await(const part of req){body+=part;if(body.length>4096){res.writeHead(413);return res.end()}}
   const form=new URLSearchParams(body),job=form.get('action')
   if(form.get('csrf')!==csrf||busy){res.writeHead(403);return res.end()}
   busy=true
   try{
    if(job==='stop'&&stop&&form.get('confirm')==='yes'){
     res.end('Host stopped. Reopen the group link launcher and choose email sign-in to resume your saved town.')
     setTimeout(stop,250)
     return
    }
    if(!book&&['guest','gmail'].includes(job)){
     if(job==='gmail'){
      await open(form.get('email'),form.get('password')||'')
      if(saved){
       if(form.get('remember')!=='yes')saved.forget()
       else if(!saved.remember(form.get('email'),form.get('password')||''))notice='The town is open, but the app password could not be saved to your keychain.'
      }
     }else book=await launch(null)
    }else if(book?.emailEnabled&&job==='match'){
     const record=candidates.find((r,i)=>r.name+' · '+(i+1)===form.get('resident'))
     check(record,'Select a character from the list.')
     const address=normalize(form.get('email'))
     book.bind(address,record)
     matches.push(esc(record.name)+' — '+esc(address))
    }else if(book?.desk&&job==='release')book.desk.release(form.get('account'))
    else if(book?.desk&&job==='assign'){
     const r=book.desk.free().find((r,i)=>r.name+' · '+(i+1)===form.get('resident'))
     check(r,'Select a character from the list.')
     book.desk.assign(form.get('account'),r.key)
    }else if(book?.desk&&job==='undo'){
     if(book.desk.undo(form.get('correction')).kept)notice='Undone. Changes they made afterwards were kept.'
    }else if(book?.shelve&&['giftOff','giftOn'].includes(job)){
     const on=job==='giftOn',g=(book.world().gifts||[]).find(g=>on?g.id===form.get('gift'):!g.off&&g.name===form.get('gift'))
     check(g,'Select a gift from the list.')
     book.shelve(g.id,on)
    }else check(false,'Refresh this page.')
    res.writeHead(303,{Location:'/'});return res.end()
   }catch(e){error=e.status?esc(e.message):'Setup failed. Check the Mac’s connection and try again.'}
   finally{busy=false}
  }
  const form=(job,fields,submit)=>`<form method="post" autocomplete="off"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="action" value="${job}">${fields}<button>${submit}</button></form>`
  const email='<input type="email" required name="email" maxlength="254">'
  const said=notice;notice=''
  function claims(){
   if(!book?.desk)return ''
   const people=book.desk.list(),holding=people.filter(p=>p.character),open=people.filter(p=>!p.character),past=book.desk.history()
   const who=p=>esc((p.name||'Not joined yet')+' — '+p.email)
   return '<section id="claims"><h2>Fix a character claim</h2><p>Releasing a character makes it available again. The person keeps their account, home plot and messages. You can undo any change here.</p>'+
    (said?'<p role="status"><b>'+esc(said)+'</b></p>':'')+
    (holding.map(p=>'<div class="claim"><b>'+esc(p.character)+'</b><small>'+who(p)+'</small>'+form('release','<input type="hidden" name="account" value="'+esc(p.id)+'">','Release')+'</div>').join('')||'<p>Nobody has claimed a character yet.</p>')+
    (open.length?'<h3>Give someone a character</h3>'+form('assign','<label>Person<select name="account" required>'+open.map(p=>'<option value="'+esc(p.id)+'">'+who(p)+'</option>').join('')+'</select></label><label>Character<input name="resident" list="free" required></label><datalist id="free">'+book.desk.free().map((r,i)=>'<option value="'+esc(r.name)+' · '+(i+1)+'"></option>').join('')+'</datalist>','Give character'):'')+
    (past.length?'<h3>Recent corrections</h3>'+past.map(c=>'<div class="claim"><span>'+(c.kind==='release'?'Released ':'Gave ')+esc(c.character)+(c.kind==='release'?' from ':' to ')+esc(c.email)+'</span><small>'+new Date(c.at).toLocaleString()+(c.undone?' · Undone':'')+'</small>'+(c.undone?'':form('undo','<input type="hidden" name="correction" value="'+esc(c.id)+'">','Undo'))+'</div>').join(''):'')+'</section>'
  }
  function shelf(){
   const made=book?.shelve?book.world().gifts||[]:[],off=made.filter(g=>g.off).sort((a,b)=>b.off-a.off).slice(0,20)
   if(!made.length)return ''
   return '<section id="gifts"><h2>Take a gift off the shelf</h2><p>For gifts friends made with AI. Nobody can send it after that. Anyone who was already given one keeps it.</p>'+
    form('giftOff','<label>Gift<input name="gift" list="made" autocomplete="off" required></label><datalist id="made">'+made.filter(g=>!g.off).map(g=>'<option value="'+esc(g.name)+'"></option>').join('')+'</datalist>','Take it off')+
    (off.length?'<h3>Off the shelf</h3>'+off.map(g=>'<div class="claim"><b>'+esc(g.name)+'</b><small>'+new Date(g.off).toLocaleString()+'</small>'+form('giftOn','<input type="hidden" name="gift" value="'+esc(g.id)+'">','Put it back')+'</div>').join(''):'')+'</section>'
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
  res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Host page</title>
<style>body{background:#0e2830;color:#173d39;font:16px/1.45 system-ui;margin:0}main{margin:5vh auto;padding:30px;max-width:540px;background:#fffbf2;border-radius:25px}h1,h2{font-family:Georgia;line-height:1.1;margin:12px 0}h2{font-size:23px}section{border-top:1px solid #d8dbcc;margin-top:22px;padding-top:12px}label,b{font-weight:650}h3{margin:18px 0 6px;font-size:16px}.claim{border:1px solid #d8dbcc;border-radius:13px;padding:10px 12px;margin:8px 0}.check{display:flex;gap:10px;margin:0 0 14px}.check input{width:auto;margin:3px 0 0}.claim small{display:block}.claim button{width:auto;padding:7px 14px;margin:8px 0 0;background:white;color:#136c5e}input,select,button,textarea{display:block;width:100%;box-sizing:border-box;border-radius:13px;padding:12px;font:inherit;border:1px solid #c5d7cc;margin:5px 0 12px}button{cursor:pointer;background:#136c5e;color:white;font-weight:650}small,a{color:#37665e}textarea{user-select:all}p{margin:10px 0}strong{color:#a13019}</style>
<main><b>✴ Host page</b><h1>${book?'Your group link':'Invite the group'}</h1><strong role="alert">${error}</strong>
${!book?`<p>Choose one mode for this playtest. Starting it creates a temporary internet link through Cloudflare. Anyone with the link can join.</p>
<section><h2>Temporary guest test</h2><p>This separate test disappears when you stop hosting.</p><p>Everyone makes an avatar and home. Guests return in the same browser for up to 24 hours. Messages stay in town.</p>${form('guest','','Start guest playtest')}</section>
<section><h2>Start or resume your saved town</h2><p>Use email sign-in to keep profiles, avatars and houses across restarts.</p><p>Friends get a code at their own email address. You can match characters before sharing the link. Email alerts are optional.</p>
<p>Use a <a target="_blank" rel="noreferrer" href="https://myaccount.google.com/apppasswords">Google app password</a> with 2-Step Verification. Friends see your sender address. The app password stays in memory on this Mac for the session.</p>
${form('gmail','<label>Gmail address'+email+'</label><label>Google app password<input name="password" type="password" autocomplete="new-password" required maxlength="32"></label>'+(saved?'<label class="check"><input type="checkbox" name="remember" value="yes"> Reopen by itself after a restart. This saves the app password in this Mac’s keychain.</label>':''),'Connect Gmail and start')}</section>`:
`<p>Copy this entire link into your group chat. Keep it within the group. Anyone with it can join and view published profiles.</p><textarea aria-label="Group link" rows="3" readonly>${esc(book.link)}</textarea><button id="copy">Copy group link</button>
<script nonce="${nonce}">document.getElementById('copy').onclick=async function(){const box=document.querySelector('textarea');box.select();try{await navigator.clipboard.writeText(box.value);this.textContent='Copied'}catch{this.textContent='Press Command + C'}}</script>
${book.emailEnabled?`<b>Email connected</b><p>Friends return with the same email, even if the group link changes.</p><section><h2>Match an existing character</h2><p>Optional. Do this before your friend joins. Check the address carefully. Whoever verifies it can review the character’s name, approximate look and selected interests. Everyone else starts fresh.</p>
${form('match','<label>Resident<input name="resident" list="residents" required></label><datalist id="residents">'+candidates.map((r,i)=>'<option value="'+esc(r.name)+' · '+(i+1)+'"></option>').join('')+'</datalist><label>Friend’s email'+email+'</label>','Save match without sending mail')}
${matches.join('<br>')}</section>${claims()}`:'<b>Guest playtest · No email required</b>'}${shelf()}`}
<section><small>${book?.archive?'Changes are saved with your town. '+(saved?'The link stays the same after a restart.':'After restarting, reconnect Gmail and share the new link.'):book?'This temporary test ends when the host stops.':''}</small>${stop?'<details><summary>Stop host</summary>'+form('stop','<input type="hidden" name="confirm" value="yes">',book?.archive?'Stop hosting and keep saves':'Stop temporary test')+'</details>':''}</section></main></html>`)
 })
 // Reopen without anyone at the keyboard. A wrong password stops trying.
 server.resume=async(wait=ms=>new Promise(r=>setTimeout(r,ms)),tries=40)=>{
  for(let i=0;i<tries&&!book;i++){
   const last=saved?.recall()
   if(!last)return false
   if(!busy){
    busy=true
    try{await open(last.user,last.password);return true}catch{}
    finally{busy=false}
   }
   await wait(Math.min(300000,15000*(i+1)))
  }
  return !!book
 }
 return server
}
