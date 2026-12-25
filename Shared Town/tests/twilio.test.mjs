import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {digits} from '../phone.mjs'
import {phoneRehearsal} from '../rehearsal.mjs'
import {connectTwilio} from '../twilio.mjs'
import {setupServer} from '../twilio-setup.mjs'
import {phoneDemo} from '../town.mjs'
const sid='AC'+'a'.repeat(32),token='b'.repeat(32),verifySid='VA'+'c'.repeat(32),serviceSid='MG'+'d'.repeat(32),verification='VE'+'e'.repeat(32)
function mock(type='Trial'){
 const calls=[]
 async function request(url,options){
  assert.equal(options.redirect,'error')
  assert.equal(options.headers.Authorization,'Basic '+Buffer.from(sid+':'+token).toString('base64'))
  const f=Object.fromEntries(options.body||[])
  calls.push({url,f})
  if(url.endsWith(sid+'.json'))return Response.json({type,status:'active',sid})
  if(url.endsWith('/Services'))return Response.json({services:[{sid:verifySid,code_length:6}]})
  if(url.endsWith('/'+verifySid))return Response.json({sid:verifySid,code_length:6})
  if(url.endsWith('/'+serviceSid))return Response.json({sid:serviceSid})
  if(url.endsWith(verifySid+'/Verifications'))return Response.json({sid:verification,status:'pending'})
  if(url.endsWith(verifySid+'/VerificationCheck'))return Response.json({status:f.VerificationSid===verification&&f.Code==='123456'?'approved':'pending'})
  if(url.endsWith('/Messages.json'))return Response.json({sid:'SM',status:'queued'})
  throw Error('Unexpected endpoint')
 }
 return {calls,request}
}
test('national and pasted numbers agree, ambiguous or partial inputs fail closed',()=>{
 assert.equal(digits('202 555 0100'),phoneDemo(0))
 assert.equal(digits('020 7946 0000','GB'),'+442079460000')
 assert.equal(digits('+44 20 7946 0000','US'),'+442079460000')
 assert.equal(digits('011 44 20 7946 0000'),'+442079460000')
 assert.equal(digits('06 12 34 56 78','FR'),'+33612345678')
 assert.equal(digits('06 12345678','IT'),'+390612345678')
 for(const n of ['202','+1-2','++12025550100','tel:2025550100','+12025550100 ext123'])assert.equal(digits(n),'')
})
test('Mac setup rejects remote posts, connects read-only and never returns secrets',async t=>{
 const {request,calls}=mock(),practice=phoneRehearsal()
 const setup=setupServer(practice,{town:'http://127.0.0.1:4287/',request})
 setup.listen(0,'127.0.0.1');await once(setup,'listening')
 t.after(()=>setup.close())
 const origin='http://127.0.0.1:'+setup.address().port
 const post=headers=>fetch(origin,{method:'POST',headers,body:new URLSearchParams({sid,token})})
 for(const headers of [{},{origin:'https://invalid.example'},{origin,'X-Forwarded-For':'127.0.0.1'}])assert.equal((await post(headers)).status,403)
 assert.equal(calls.length,0)
 const result=await post({origin}),html=await result.text()
 assert.match(html,/Twilio connected/)
 assert(!html.includes(token)&&!html.includes(sid))
 assert.equal(calls.length,2)
 assert(practice.verifySms&&!practice.sms)
})
test('trial verifies one owner by SMS, no Messages fallback or custom texts',async()=>{
 const {request,calls}=mock(),phone=phoneDemo(0),legacy=[]
 const p=phoneRehearsal({send:(...args)=>legacy.push(args)})
 p.setup=true
 await assert.rejects(p.code(phone,true),/Connect Twilio/)
 await assert.rejects(connectTwilio({sid,token,serviceSid},request),/trial accounts/)
 p.connect(await connectTwilio({sid,token},request))
 await assert.rejects(p.code(phone,false),/Mac/)
 await p.code(phone,true)
 assert.deepEqual(calls.at(-1).f,{To:phone,Channel:'sms'})
 await assert.rejects(p.verify(phone,'111111',true),/code/)
 assert(!p.paired)
 await p.verify(phone,'123456',true)
 assert(p.paired&&!p.alerts)
 await assert.rejects(p.verify(phone,'123456',true),/code/)
 await assert.rejects(p.code(phoneDemo(2),false),/paired/)
 await p.deliver({}, {}, {}, '')
 assert.equal(legacy.length,0)
 assert(!calls.some(x=>x.url.endsWith('/Messages.json')))
})
test('approved-service test honors consent and routes all roles to paired number',async()=>{
 const {calls,request}=mock('Full'),p=phoneRehearsal(),phone=phoneDemo(1)
 p.connect(await connectTwilio({sid,token,verifySid,serviceSid},request))
 for(const consent of [false,true]){
  await p.code(phone,true)
  await p.verify(phone,'123456',consent)
  await p.deliver({members:[{id:'b',profile:{name:'Bee'}}]},{from:'a',to:'b',type:'talk'},{body:'Test. Reply STOP to opt out.'},'')
  assert.equal(calls.filter(x=>x.url.endsWith('/Messages.json')).length,Number(consent))
 }
 assert.deepEqual(calls.at(-1).f,{To:phone,MessagingServiceSid:serviceSid,Body:'[Test for Bee]\nTest. Reply STOP to opt out.'})
})
