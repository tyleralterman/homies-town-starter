// node tests/claude-designs/town.mjs OUT  Made-up residents ask for the samples, save them and stand in the live map.
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../../server.mjs'
import {claudeStudio} from '../../workshop/claude.mjs'
import {phoneDemo} from '../../town.mjs'
import {cases} from './cases.mjs'
import {replies} from './replies.mjs'
const out=process.argv[2],port=4279,origin='http://127.0.0.1:'+port
const byText=Object.fromEntries(cases.map(c=>[c[2],replies[c[0]]])),text=Object.fromEntries(cases.map(c=>[c[0],c[2]]))
const interpret=Object.assign(claudeStudio(async q=>byText[q.input]),{maker:'Anthropic'})
const server=createTown({demo:true,port,interpret});server.listen(port,'127.0.0.1');await once(server,'listening')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const pairs=[['teapot','chef'],['whale','snail'],['treehouse','beekeeper'],['observatory','wizard'],['icecastle','cactus']],errors=[]
for(const [i,[house,who]] of pairs.entries()){
 const c=await b.newContext({viewport:{width:1000,height:760}}),post=async d=>{const r=await c.request.post(origin+'/api',{headers:{origin},data:d}),j=await r.json();if(!r.ok())throw Error(j.error);return j}
 let v=await post({op:'login',phone:phoneDemo(i+1),code:'123456'});const me=v.people.find(p=>p.id===v.me)
 const h=(await post({op:'avatarPreview',description:text[house],mode:'house'})).patch,a=(await post({op:'avatarPreview',description:text[who],mode:'avatar'})).patch
 await post({op:'profile',profile:{...me,style:{...me.style,look:9,...a,...h}}});await c.close()
}
for(const [i,[house]] of pairs.slice(0,3).entries()){
 const c=await b.newContext({viewport:{width:1000,height:760}});await c.request.post(origin+'/api',{headers:{origin},data:{op:'login',phone:phoneDemo(i+1),code:'123456'}})
 const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>errors.push(e.message));await p.goto(origin)
 await p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady)
 await p.evaluate(()=>act('door',me.id))
 await p.waitForTimeout(3500);await p.screenshot({path:out+'/town-'+house+'.png'});await c.close()
}
console.log('page errors',errors);await b.close();server.close();process.exit()
