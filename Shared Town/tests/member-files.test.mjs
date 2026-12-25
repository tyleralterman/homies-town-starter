import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createTown} from '../server.mjs'
// How the town matches people goes only to those who have finished joining.
test('Matching files are for finished members',async()=>{
 const port=20000+Math.floor(Math.random()*20000),url='http://127.0.0.1:'+port,server=createTown({demo:true,port});server.listen(port,'127.0.0.1');await once(server,'listening')
 const post=(body,cookie='')=>fetch(url+'/api',{method:'POST',headers:{origin:url,cookie,'content-type':'application/json'},body:JSON.stringify(body)})
 const join=async phone=>(await post({op:'login',phone,code:'123456'})).headers.get('set-cookie')?.split(';')[0]||''
 try{
  for(const f of ['/suggestions.js','/common-ground.mjs']){
   const out=await fetch(url+f);assert.equal(out.status,404,f);assert.doesNotMatch(await out.text(),/Butoh/)
   assert.equal((await fetch(url+f,{headers:{cookie:'ht_demo_'+port+'='+'a'.repeat(64)}})).status,404)
  }
  assert.doesNotMatch(await (await fetch(url+'/')).text(),/suggestions\.js/)
  const cookie=await join('+12025550101')
  assert(cookie,'signed in')
  for(const f of ['/suggestions.js','/common-ground.mjs']){
   const r=await fetch(url+f,{headers:{cookie}});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);assert.match(await r.text(),/export/)
   assert.equal((await fetch(url+f,{headers:{cookie,'if-none-match':r.headers.get('etag')}})).status,304)
  }
 }finally{server.close();server.closeAllConnections()}
})
