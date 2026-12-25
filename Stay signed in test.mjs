// Made-up people and a temporary folder only.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {openArchive} from './Town archive.mjs'
import {groupBook} from './Group pilot.mjs'
import {createTown} from './Shared Town/server.mjs'
process.chdir(fileURLToPath(new URL('./Shared Town/',import.meta.url)))
const dir=mkdtempSync(join(tmpdir(),'stay-')),o='https://trial.invalid',mail=[]
let a,b,t,u
async function open(){
 a=openArchive(dir);b=groupBook(o,async(...q)=>{mail.push(q)},Date.now,a,'stay0000000000000000000000000000')
 t=createTown({origin:o,invites:b.invites,guestMail:b});t.listen(0,'127.0.0.1');await once(t,'listening');u='http://127.0.0.1:'+t.address().port+'/api'
}
async function close(){t.closeAllConnections();t.close();await once(t,'close');try{a.close()}catch{}}
const call=(cookie,body)=>fetch(u,{method:body?'POST':'GET',headers:{origin:o,'content-type':'application/json',...(cookie?{cookie}:{})},body:body&&JSON.stringify(body)})
const invite='stay0000000000000000000000000000'
async function signIn(email){
 assert.equal((await call('',{op:'mailCode',invite,email})).status,200)
 const r=await call('',{op:'join',invite,email,code:JSON.stringify(mail.at(-1)).match(/\b\d{6}\b/)[0]})
 assert.equal(r.status,200)
 const set=r.headers.get('set-cookie');assert.match(set,/HttpOnly.*Max-Age=34560000; Secure/)
 return set.split(';')[0]
}
const me=async c=>{const v=await(await call(c)).json();return v.me||null}
const copyDb=f=>{const d=new DatabaseSync(f,{readOnly:true});try{return d.prepare('SELECT * FROM sessions').all()}finally{d.close()}}
try{
 await open()
 const phone=await signIn('wren@example.invalid');assert.equal((await call(phone,{op:'profile',profile:{name:'Wren',style:{look:3}}})).status,200)
 const desk=await signIn('wren@example.invalid'),other=await signIn('finch@example.invalid'),id=await me(phone)
 assert(id);assert.equal(await me(desk),id);assert.notEqual(await me(other),id)
 await close();await open()
 assert.equal(await me(phone),id);assert.equal(await me(desk),id)
 // The file holds no usable sign-in, and its contents don't work as one.
 const raw=phone.split('=')[1],live=join(dir,'town.sqlite')
 assert(!readFileSync(live).includes(raw))
 for(const row of copyDb(live))assert.equal(await me('ht='+row.token),null)
 // Signing out ends that device for good and leaves the other one alone.
 assert.equal((await call(phone,{op:'logout'})).status,200)
 assert.equal(await me(phone),null);assert.equal(await me(desk),id)
 a.backup();await close();await open()
 assert.equal(await me(phone),null);assert.equal(await me(desk),id)
 for(const f of readdirSync(dir).filter(n=>n.startsWith('save-')))assert.equal(copyDb(join(dir,f)).length,0)
 // A visit extends an older sign-in, and an expired one stops working.
 a.logins.prepare('UPDATE sessions SET expires=?').run(Date.now()+86400000)
 assert.match((await call(desk)).headers.get('set-cookie')||'',/Max-Age=34560000/);assert.equal((await call(desk)).headers.get('set-cookie'),null)
 a.logins.prepare('UPDATE sessions SET expires=?').run(Date.now()-1);assert.equal(await me(desk),null)
 await close();console.log('PASS: sign-ins survive restarts on two devices, renew, expire, sign out for good, and never appear in the file or backups')
}finally{rmSync(dir,{recursive:true,force:true})}
process.exit()
