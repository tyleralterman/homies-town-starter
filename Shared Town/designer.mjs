// Chooses who draws a member's house or avatar. Claude first when a key is set,
// then the model on the host Mac, then the manual controls.
import Anthropic from '@anthropic-ai/sdk'
import {spawnSync} from 'node:child_process'
import {claudeStudio} from './workshop/claude.mjs'
import {localStudio} from './studio-local.mjs'
import {avatarAI} from './avatar-ai.mjs'

const model='claude-opus-5-6'
// Only the description goes to Anthropic. No name, email or profile.
export function claudeAsk(key,{daily=80,gifts=25,client=new Anthropic({apiKey:key,timeout:55000,maxRetries:0}),now=Date.now}={}){
 let day='',used=0,given=0
 return async({system,input,schema,previous,wrong,effort='medium',mode})=>{
  const today=new Date(now()).toISOString().slice(0,10)
  if(day!==today){day=today;used=0;given=0}
  // Gifts have their own share, so most of the day's drawings are always left for avatars and houses.
  if(mode==='gift'&&given>=gifts)throw Object.assign(Error('That’s all the new gifts the town can make today. Pick one from the shelf, or make yours tomorrow.'),{status:429,plain:true})
  if(mode==='gift')given++
  if(++used>daily)throw Error('Daily design limit')
  const messages=[{role:'user',content:input}]
  if(previous)messages[0].content=`<request>${input}</request>\n<draft>${JSON.stringify(previous)}</draft>\nThis draft has visible faults:\n- ${wrong.join('\n- ')}\nReturn the whole design again with these fixed. Every object, colour and count in the request must still be there.`
  const r=await client.beta.messages.create({model,max_tokens:16000,
   betas:['server-side-fallback-2026-07-01'],fallbacks:'default',
   system:[{type:'text',text:system,cache_control:{type:'ephemeral'}}],
   output_config:{effort,format:{type:'json_schema',schema}},messages},mode==='gift'?{timeout:80000}:undefined)
  if(r.stop_reason!=='end_turn')throw Error('No design: '+r.stop_reason)
  return JSON.parse(r.content.filter(b=>b.type==='text').at(-1).text)
 }
}
export function chain(claude,local){
 if(!claude)return local||null
 return Object.assign(async(description,mode)=>{
  try{return await claude(description,mode)}
  catch(e){
   if((e.status===400||e.plain)&&!(e instanceof Anthropic.APIError))throw e
   console.warn('Claude design unavailable:',e.status||'',e.name)
   if(local)return local(description,mode)
   throw Object.assign(Error('The designer is resting. Use the design controls, or try again later.'),{status:503})
  }
 },{maker:'Anthropic'})
}
// The host Mac keeps the key in the login keychain, never in a file, an argument or a log.
// A cloud host sets TOWN_CLAUDE_KEY in its secret store. Tests never read the keychain.
export function savedKey(service='Homies Town Claude',keychain=''){
 if(process.platform!=='darwin')return ''
 const r=spawnSync('/usr/bin/security',['find-generic-password','-s',service,'-w',...(keychain?[keychain]:[])],{encoding:'utf8',timeout:5000})
 return r.status===0?r.stdout.trim():''
}
// One allowance a day, shared by everything in town that asks Claude.
const asks=new Map()
export function townAsk(env=process.env,key=env.TOWN_CLAUDE_KEY?.trim()){
 if(!key)return null
 if(!asks.has(key))asks.set(key,claudeAsk(key,{daily:Number(env.TOWN_CLAUDE_DAILY)||80,gifts:Number(env.TOWN_CLAUDE_GIFTS)||25}))
 return asks.get(key)
}
export function designer({pilot=false,env=process.env}={}){
 const key=env.TOWN_CLAUDE_KEY?.trim()||(pilot&&env===process.env&&!env.NODE_TEST_CONTEXT&&savedKey())
 const local=(!pilot&&avatarAI(env.TOWN_AVATAR_OPENAI_KEY))||localStudio()
 return chain(key&&claudeStudio(townAsk(env,key)),local)
}
