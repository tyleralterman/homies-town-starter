// For the single-phone rehearsal only. No credential storage, account creation or purchasing.
import {check} from './town.mjs'
const valid=(v,prefix)=>typeof v==='string'&&v.startsWith(prefix)&&/^[A-Z]{2}[a-f0-9]{32}$/i.test(v)
export async function connectTwilio({sid,token,verifySid='',serviceSid=''},request=fetch){
 check(valid(sid,'AC')&&/^[0-9a-f]{32}$/i.test(token),'Copy your live Account SID and Auth Token from the same Twilio account.')
 check(!verifySid||valid(verifySid,'VA'),'The Verify Service SID starts with VA.')
 check(!serviceSid||valid(serviceSid,'MG'),'The Messaging Service SID starts with MG.')
 const headers={Authorization:'Basic '+Buffer.from(sid+':'+token).toString('base64')}
 const account='https://api.twilio.com/2010-04-01/Accounts/'+sid
 const verify='https://verify.twilio.com/v2/Services'
 async function call(url,form){
  let res,json
  try{
   res=await request(url,{headers,redirect:'error',signal:AbortSignal.timeout(15000),...(form?{method:'POST',body:new URLSearchParams(form)}:{})})
   json=await res.json()
  }catch{check(false,'Couldn’t reach Twilio. Check the Mac’s connection and retry.',503)}
  if(!res.ok){
   if(res.status===401&&url!==verify)check(false,'Twilio rejected the credentials. Check the live Account SID and Auth Token.',400)
   if(res.status===429)check(false,'Twilio needs a pause. Wait a minute before retrying.',429)
   // The person replied STOP earlier. Callers need to know that apart from other failures.
   if(json.code===21610)throw Object.assign(Error('Check the verified numbers and SMS permissions in Twilio.'),{status:400,code:21610})
   if(json.code===21608||json.code===60223)check(false,'Check the verified numbers and SMS permissions in Twilio.',400)
   if(url.endsWith('/VerificationCheck')&&res.status===404)return {status:'expired'}
   if(url===verify)check(false,'Open Try out Verify in Twilio, then enter its VA service ID under Service settings.',400)
   check(false,'Twilio could not complete the request. Check your service and delivery logs.'+(Number.isInteger(json.code)?' Error '+json.code+'.':''),503)
  }
  return json
 }
 const info=await call(account+'.json')
 check(info.status==='active'&&info.sid===sid,'Check that your Twilio account is active.')
 const trial=info.type==='Trial'
 let service
 // Trial API access may be limited to starting and checking codes. In that
 // case accept the VA identifier copied from Try out Verify directly.
 if(verifySid)service=trial?{sid:verifySid}:await call(verify+'/'+verifySid)
 else{
  const list=await call(verify)
  const named=list.services.filter(s=>s.friendly_name==='Homies Town')
  service=named.length===1?named[0]:list.services.length===1&&!list.meta?.next_page_url?list.services[0]:null
 }
 check(valid(service?.sid,'VA')&&(!verifySid||service.sid===verifySid),'Open Try out Verify in Twilio. Copy its VA identifier into Service settings, then reconnect.')
 check(!service.code_length||service.code_length===6,'Choose a Verify service with six-digit codes.')
 const endpoint=verify+'/'+service.sid
 const adapter={
  trial,
  async start(To){
   const r=await call(endpoint+'/Verifications',{To,Channel:'sms'})
   check(valid(r.sid,'VE')&&r.status==='pending','Twilio couldn’t start verification.',503)
   return r.sid
  },
  async checkCode(VerificationSid,Code){
   return (await call(endpoint+'/VerificationCheck',{VerificationSid,Code})).status==='approved'
  }
 }
 if(serviceSid){
  check(info.type==='Full','For trial accounts leave the Messaging Service blank. Custom alerts need an upgraded account.')
  const messaging=await call('https://messaging.twilio.com/v1/Services/'+serviceSid)
  check(messaging.sid===serviceSid,'Check your Messaging Service SID.')
  // US carriers block texts from a number until its registration is approved.
  adapter.approved=async()=>((await call('https://messaging.twilio.com/v1/Services/'+serviceSid+'/Compliance/Usa2p')).compliance||[]).some(c=>c.campaign_status==='VERIFIED')
  adapter.send=async(To,Body)=>{
   const result=await call(account+'/Messages.json',{MessagingServiceSid:serviceSid,To,Body})
   check(!!result.sid&&!['failed','undelivered','canceled'].includes(result.status),'SMS submission failed.')
  }
 }
 return adapter
}
