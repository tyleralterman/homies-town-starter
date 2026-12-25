import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createTown} from '../server.mjs'
import {phoneDemo} from '../town.mjs'
test('Member server with fake SMS transport, sessions and approved list',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'town-test-')),list=join(dir,'numbers')
 const one=phoneDemo(8),two=phoneDemo(9)
 writeFileSync(list,[one,two].join('\n'))
 Object.assign(process.env,{TWILIO_ACCOUNT_SID:'test',TWILIO_AUTH_TOKEN:'mock',TWILIO_SERVICE_SID:'test',TWILIO_VERIFY_SID:'test',TOWN_ALLOWLIST:list})
 const origin='https://example.org',texts=[]
 const server=createTown({origin,path:join(dir,'test.sqlite'),transport:async(url,msg)=>{
  if(url.endsWith('VerificationCheck'))return {status:msg.Code==='654321'?'approved':'pending'}
  texts.push(msg);return {}
 }})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const host='http://127.0.0.1:'+server.address().port
 async function call(cookie='',body,site=origin){
  const r=await fetch(host+'/api',{method:body?'POST':'GET',headers:{origin:site,'content-type':'application/json',cookie},body:JSON.stringify(body)})
  return {...await r.json(),cookie:r.headers.get('set-cookie'),status:r.status}
 }
 assert.equal((await call()).people,undefined)
 assert.equal((await call('',{op:'code',phone:one},'https://other.example.org')).status,403)
 await call('',{op:'code',phone:phoneDemo(5)});assert.equal(texts.length,0)
 assert.equal((await call('',{op:'login',phone:one,code:'123456'})).status,401)
 const sign=async(phone,name)=>{
  await call('',{op:'code',phone})
  const auth=await call('',{op:'login',phone,code:'654321'})
  assert.match(auth.cookie,/HttpOnly.*Secure/)
  const cookie=auth.cookie.split(';')[0]
  await call(cookie,{op:'prefs',prefs:{talk:true}})
  await call(cookie,{op:'profile',profile:{name,tags:['Tea']}})
  return {cookie,id:auth.me}
 }
 const a=await sign(one,'Puff'),b=await sign(two,'Pear')
 await call(a.cookie,{op:'profile',to:b.id,profile:{name:'Puff',phone:two,id:b.id,privateNotes:'hidden'}})
 const v=await call(b.cookie)
 assert.equal(v.people.find(p=>p.id===b.id).name,'Pear');assert(!JSON.stringify(v).includes('hidden'))
 assert.equal((await call(a.cookie,{op:'profile',profile:{name:'Puff',links:[{url:'javascript:bad'}]}})).status,400)
 await call(a.cookie,{op:'wassup',to:b.id,body:'Private words'});assert.equal(texts.length,3)
 await call(b.cookie,{op:'wassup',to:a.id});assert.equal(texts.length,4)
 for(const t of texts.slice(2))assert(![one,two,'Private words'].some(x=>t.Body.includes(x)))
 writeFileSync(list,one)
 assert.equal((await call(b.cookie)).me,undefined)
 assert.equal((await call(a.cookie)).people.length,1)
 await call(a.cookie,{op:'logout'});assert.equal((await call(a.cookie)).me,undefined)
})
test('Code files are kept by the browser and checked for changes; nothing personal is',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'town-test-')),list=join(dir,'numbers')
 writeFileSync(list,phoneDemo(8))
 Object.assign(process.env,{TWILIO_ACCOUNT_SID:'test',TWILIO_AUTH_TOKEN:'mock',TWILIO_SERVICE_SID:'test',TWILIO_VERIFY_SID:'test',TOWN_ALLOWLIST:list})
 const server=createTown({origin:'https://example.org',path:join(dir,'test.sqlite'),transport:async()=>({})})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 const host='127.0.0.1:'+server.address().port,get=(path,headers={})=>fetch('http://'+host+path,{headers:{host,...headers}})
 for(const path of ['/','/app.js','/theme.css']){
  const first=await get(path),tag=first.headers.get('etag')
  assert.equal(first.status,200);assert.equal(first.headers.get('cache-control'),'private, no-cache');assert.match(tag,/^"[a-f0-9]{20}"$/)
  assert((await first.text()).length>100)
  for(const sent of [tag,'W/'+tag,'"other", W/'+tag]){const again=await get(path,{'if-none-match':sent});assert.equal(again.status,304);assert.equal(await again.text(),'')}
  assert.equal((await get(path,{'if-none-match':'"somethingelse"'})).status,200)
 }
 assert.equal((await get('/api')).headers.get('cache-control'),'private, no-store')
 assert.equal((await get('/api')).headers.get('etag'),null)
})
