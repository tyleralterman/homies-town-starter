import {strict as assert} from 'node:assert'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readdirSync,copyFileSync,mkdirSync,renameSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openArchive} from './Town archive.mjs'
import {groupBook} from './Group pilot.mjs'
import {createTown} from './Shared Town/server.mjs'

if(process.argv[2]==='serve'){
 const dir=process.argv[3],origin='https://'+process.argv[4]+'.invalid'
 const archive=openArchive(dir)
 const guestMail=groupBook(origin,async(email,subject,body)=>process.send({code:body.match(/\d{6}/)[0]}),Date.now,archive)
 if(!archive.accounts().length)guestMail.bind('bird@example.invalid',{id:'secret-test',name:'Bird',style:{look:8},tags:['Film']})
 const server=createTown({origin,guestMail,invites:guestMail.invites})
 server.listen(0,'127.0.0.1',()=>process.send({origin,port:server.address().port,invite:[...guestMail.invites][0]}))
}else{
 const dir=mkdtempSync(join(tmpdir(),'town-test-'))
 let child
 async function start(folder,domain){
  child=spawn(process.execPath,[process.argv[1],'serve',folder,domain],{stdio:['ignore','inherit','inherit','ipc']})
  const [{port,origin,invite}]=await once(child,'message')
  async function post(body,cookie=''){
   const r=await fetch('http://127.0.0.1:'+port+'/api',{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
   const v=await r.json()
   assert.equal(r.status,200,v.error)
   assert(!JSON.stringify(v).includes('@example.invalid'))
   return {v,cookie:r.headers.get('set-cookie')?.split(';')[0]}
  }
  async function login(email){
   const pending=once(child,'message')
   await post({op:'mailCode',email,invite})
   return post({op:'join',email,invite,code:(await pending)[0].code})
  }
  return {post,login}
 }
 async function stop(){
  const exit=once(child,'exit')
  child.kill('SIGKILL')
  await exit
 }
 try{
  const t=await start(dir,'first')
  const a=await t.login('BIRD@example.invalid')
  assert.equal(a.v.welcome.name,'Bird')
  const art='<circle cx="16" cy="20" r="6" fill="#122233"/>'
  const profile={name:'Robin',bio:'I paint',house:'The Nest',tags:['Film'],style:{look:9,shirt:'#abcdef',shape:'custom',mask:'custom',structure:[['house',art]],sculpt:[['head',art]]}}
  const first=(await t.post({op:'profile',profile,emailAlerts:true,photo:'data:image/jpeg;base64,/9j/AAAA'},a.cookie)).v
  const own=v=>v.people.find(p=>p.id===v.me)
  assert.equal(own(first).style.sculpt[0][1],art)
  assert.equal(own(first).style.structure[0][1],art)
  const b=await t.login('star@example.invalid')
  await t.post({op:'profile',profile:{name:'Star',house:'Moon'}},b.cookie)
  await t.post({op:'profile',profile:{...profile,bio:'I draw'}},a.cookie)
  await stop()
  const u=await start(dir,'second'),again=(await u.login('bird@example.invalid')).v
  assert.equal(again.me,a.v.me)
  assert.equal(again.prefs.talk,true)
  assert.deepEqual(own(again).style,own(first).style)
  assert.equal(own(again).bio,'I draw')
  assert.equal(own(again).house,'The Nest')
  assert.equal(own(again).plot,own(first).plot)
  assert(own(again).photo)
  const other=(await u.login('star@example.invalid')).v
  assert.equal(other.me,b.v.me)
  assert.equal(own(other).house,'Moon')
  assert.equal(again.people.length,2)
  await stop()
  const restored=join(dir,'recovery')
  mkdirSync(restored)
  const files=readdirSync(dir).filter(f=>f.startsWith('save-')).sort()
  assert(files.length>=2)
  copyFileSync(join(dir,files.at(-1)),join(restored,'town.sqlite'))
  const recovered=await start(restored,'third')
  assert.deepEqual(own((await recovered.login('bird@example.invalid')).v),own(again))
  await stop()
  renameSync(join(dir,'town.sqlite'),join(dir,'old'))
  assert.throws(()=>openArchive(dir),/Missing town/)
  console.log('PASS: matched + new accounts, forced termination, changed link, latest profile, avatar + home art, photo, plot, alerts, backup recovery and missing-file guard')
 }finally{
  if(child?.exitCode===null&&!child.signalCode)child.kill()
  rmSync(dir,{recursive:true,force:true})
 }
}
