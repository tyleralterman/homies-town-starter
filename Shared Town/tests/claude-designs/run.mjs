// node tests/claude-designs/run.mjs OUT  Sends the saved replies through the same checks as a live request.
import {writeFileSync,mkdirSync} from 'node:fs'
import {claudeStudio,faults} from '../../workshop/claude.mjs'
import {cases} from './cases.mjs'
import {replies} from './replies.mjs'
const out=process.argv[2],all={};mkdirSync(out,{recursive:true})
for(const [name,mode,text] of cases)try{
 const patch=await claudeStudio(async()=>replies[name])(text,mode),kept=['houseArt','headArt','hatArt','bodyArt','rideArt'].flatMap(k=>patch[k]||[]).length
 if(kept!==replies[name].parts.length)console.log(name,'kept',kept,'of',replies[name].parts.length)
 for(const f of faults(replies[name],mode))console.log(name,f)
 all[name]={mode,text,patch}
}catch(e){console.log(name,'FAILED',e.message)}
writeFileSync(out+'/designs.json',JSON.stringify(all,null,1))
