// node tests/claude-designs/live.mjs OUT [name...]  Sends made-up requests to the real API with the saved key. This costs API credits.
import {writeFileSync,mkdirSync} from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'
import {claudeStudio} from '../../workshop/claude.mjs'
import {claudeAsk,savedKey} from '../../designer.mjs'
import {cases,more} from './cases.mjs'
const [out,...only]=process.argv.slice(2),key=process.env.TOWN_CLAUDE_KEY?.trim()||savedKey()
if(!key){console.log('No key saved');process.exit(1)}
mkdirSync(out,{recursive:true})
const real=new Anthropic({apiKey:key,timeout:55000,maxRetries:0}),all={};let used
const client={beta:{messages:{create:async body=>{const r=await real.beta.messages.create(body);used.push({stop:r.stop_reason,...r.usage});return r}}}}
const draw=claudeStudio(claudeAsk(key,{daily:30,client}))
const cost=u=>(u.input_tokens*4+(u.cache_creation_input_tokens||0)*5+(u.cache_read_input_tokens||0)*.2+u.output_tokens*20)/1e6
for(const [name,mode,text] of [...cases,...more]){
 if(only.length&&!only.includes(name))continue
 used=[];const from=Date.now()
 try{all[name]={mode,text,patch:await draw(text,mode)}}catch(e){console.log(name,'FAILED',e.status||'',e.message)}
 console.log(name,((Date.now()-from)/1000).toFixed(1)+'s',used.map(u=>u.stop+' out '+u.output_tokens+' $'+cost(u).toFixed(3)).join(' | '))
}
writeFileSync(out+'/designs.json',JSON.stringify(all,null,1))
