// Isolated owner rehearsal. Never attach this adapter to a member database.
import {randomInt} from 'node:crypto'
import {spawn} from 'node:child_process'
import {check} from './town.mjs'

export const messageScript=`use framework "Foundation"
use scripting additions
on run
 set destination to system attribute "TEST_RECIPIENT"
 set bodyText to ((current application's NSProcessInfo's processInfo()'s environment()'s objectForKey:"TEST_MESSAGE") as text)
 tell application "Messages"
  set sourceAccount to first account whose service type is iMessage and enabled is true
  set targetPerson to participant destination of sourceAccount
  send bodyText to targetPerson
 end tell
end run`

function appleMessage(to,body){
 return new Promise((resolve,reject)=>{
  const proc=spawn('/usr/bin/osascript',['-e',messageScript],{stdio:'ignore',env:{PATH:'/usr/bin:/bin',TEST_RECIPIENT:to,TEST_MESSAGE:body.replace(/\r\n?|[\u2028\u2029]/g,'\n')},timeout:50000})
  proc.on('error',reject)
  proc.on('close',status=>status===0?resolve():reject(Error('Messages unavailable')))
 })
}
export function phoneRehearsal({phoneOrigin,sms=false,send=appleMessage,clock=Date.now}={}){
 let owner='',challenge,alerts=false,provider
 const reports=new Map()
 return {
  phoneOrigin,
  connect(next){provider=next;challenge=null;alerts=false;reports.clear()},
  get sms(){return provider?!!provider.send:sms},
  get verifySms(){return !!provider},
  get alerts(){return alerts},
  get paired(){return !!owner},
  async code(phone,canPair){
   check(!this.setup||provider,'Connect Twilio on this Mac first.',403)
   check(owner?owner===phone:canPair,owner?'Use the phone paired on this Mac.':'Start on the host’s Tailscale account or Mac.',403)
   check(!challenge||clock()-challenge.at>=20000,'Wait 20 seconds before sending a new code.',429)
   const trial=challenge={phone,at:clock(),code:provider?null:String(randomInt(100000,1000000)),tries:0}
   try{
    if(provider)trial.id=await provider.start(phone)
    else await send(phone,'Homies Town test code: '+trial.code+'. Valid for 5 minutes. Do not share it.'+(this.phoneOrigin?' Open on your phone via Tailscale: '+this.phoneOrigin+'/':''))
    trial.ready=true
   }catch(error){
    if(challenge===trial)challenge=null
    if(provider&&error.status)throw error
    check(false,sms?'SMS could not be sent. Check the sending service.':'Messages couldn’t send. Check that iMessage is signed in and allow Messages automation on the Mac.',503)
   }
  },
  async verify(phone,code,consent){
   const c=challenge
   check(c?.ready&&clock()-c.at<300000&&++c.tries<=5&&c.phone===phone&&typeof code==='string'&&/^\d{6}$/.test(code),'Check your number and code, or get a new code.',401)
   const ok=provider?await provider.checkCode(c.id,code):c.code===code
   check(ok&&c===challenge&&clock()-c.at<300000,'Check your number and code, or get a new code.',401)
   challenge=null
   check(!owner||owner===phone,'This rehearsal is already paired.',403)
   owner=phone
   alerts=consent===true&&(!provider||!!provider.send)
  },
  view(snapshot){
   for(const p of snapshot.people)if(p.number)p.number=owner
   return {...snapshot,practice:true,practiceAlerts:alerts,practiceHome:this.homeId,
    dispatch:reports.get(snapshot.me)||''}
  },
  async deliver(state,e,msg,url){
   if(!owner||!alerts)return
   const receiver=state.members.find(m=>m.id===e.to)
   const target=(this.phoneOrigin||url)+'/#seat/'+e.to+'/inbox'
   let body=(this.sms?msg.body:msg.body.replace(/\s+Reply STOP to opt out\.$/,'')).replace(/https?:\/\/\S+\/#(?:person\/\S+|inbox)/,target)
   if(e.type==='match')body=body.replace(state.members.find(m=>m.id===e.from).phone,owner)
   const text='[Test for '+receiver.profile.name+']\n'+body
   try{await (provider?provider.send:send)(owner,text);reports.set(e.from,(this.sms?'SMS submitted for ':'Handed to Messages for ')+receiver.profile.name+'.')}
   catch{reports.set(e.from,(this.sms?'SMS':'Messages')+' failed. Open the other inbox to continue.')}
  }
 }
}

