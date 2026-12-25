// Describe it, preview it, save it, see it on the street: with the model on the host Mac,
// and with Claude, which draws for the live town. The model's side is a stand-in with set
// replies, so this checks everything around it and never what a model happens to draw.
// LOCAL_MODEL=1 also draws with the real model on this Mac. That one can miss: it's to look at.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {phoneDemo} from '../town.mjs'
import {chain} from '../designer.mjs'
import {claudeStudio} from '../workshop/claude.mjs'
import {cases} from './claude-designs/cases.mjs'
import {replies} from './claude-designs/replies.mjs'

const art=(...colors)=>'<svg viewBox="0 0 200 200">'+colors.map((c,i)=>'<ellipse cx="100" cy="'+(60+i*22)+'" rx="'+(90-i*14)+'" ry="'+(50-i*7)+'" fill="'+c+'"/>').join('')+'</svg>'
const drawings={head:art('#49b847','#2f7d31','#f5e663','#1b2b1b'),chest:art('#268259','#1b5c40','#ffffff','#e0b83c'),ride:art('#8353ad','#b58be0','#fff1a8','#4a2a6b'),house:art('#91d5b0','#cf4238','#ffffff','#6b3f2a','#ff7aa8')}
// What the model answers to "split this into parts", chatter and strays included.
const parts={
 'A lizard face':'Here are your briefs:\nhead Green lizard head with a long snout and yellow slit eyes',
 'A lizard face, a green suit and gold round glasses. I float on a purple cloud trailing stars.':'head Green lizard head wearing round gold glasses\nchest Tailored green suit with a gold tie\nride Puffy purple cloud trailing little yellow stars\nmoon Something nobody asked for',
 'I want a lavender axolotl head with pink gills. I ride on a giant watermelon slice.':'head Lavender axolotl head with feathery pink gills\nride Giant watermelon slice with black seeds'
}
// A folder laid out like Homies Studio, holding a model package that gives those answers.
// Every request the town makes of it is written down.
function standIn(t){
 const folder=mkdtempSync(join(tmpdir(),'studio-stand-in-')),box=join(folder,'node_modules/node-llama-cpp')
 t.after(()=>rmSync(folder,{recursive:true,force:true}))
 mkdirSync(box,{recursive:true});writeFileSync(join(folder,'designer.gguf'),'');writeFileSync(join(folder,'package.json'),'{}')
 writeFileSync(join(box,'package.json'),JSON.stringify({name:'node-llama-cpp',type:'module',main:'index.js'}))
 writeFileSync(join(box,'index.js'),`
export const getLlama=async()=>({loadModel:async()=>({createContext:async()=>({getSequence:()=>({tokenMeter:{getState:()=>({})},dispose(){}})})}),createGrammarForJsonSchema:async()=>({})})
export class LlamaChatSession{constructor(o){this.o=o} async prompt(input,settings){return globalThis.studioReply(this.o.systemPrompt,input,settings)} dispose(){}}`)
 const asked=[];let stumbled=false
 globalThis.studioReply=(system,input)=>{
  const part=system.match(/SVG of the following (\w+)/)?.[1];asked.push([part||'parts',input])
  if(!part){assert(parts[input],'an unexpected request: '+input);return parts[input]}
  // The first drawing comes back unfinished, as they sometimes do. The town asks again.
  if(!stumbled){stumbled=true;return '<svg viewBox="0 0 200 200"><circle cx="100"'}
  assert(drawings[part],'an unexpected part: '+part);return drawings[part]
 }
 return {folder,asked}
}
async function open(t,port,interpret){
 const origin='http://127.0.0.1:'+port,server=createTown({demo:true,port,interpret})
 server.listen(port,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});t.after(()=>browser.close())
 const p=await browser.newPage({viewport:{width:1220,height:850}}),errors=[];p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.request.post(origin+'/api',{headers:{origin},data:{op:'login',phone:phoneDemo(1),code:'123456'}})
 await p.goto(origin)
 return {p,errors,
  click:name=>p.getByRole('button',{name,exact:true}).click(),
  edit:async what=>{await p.evaluate(w=>act('edit',w),what);await p.locator('#panel [name=prompt]').waitFor()},
  save:async()=>{await p.getByRole('button',{name:'Save changes',exact:true}).click();await p.locator('#panel').waitFor({state:'hidden'})},
  saved:async()=>{const x=await (await p.request.get(origin+'/api')).json();return x.people.find(m=>m.id===x.me).style},
  shot:async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})},
  async generate(s,n){
   await p.locator('#panel [name=prompt]').fill(s)
   const [r]=await Promise.all([p.waitForResponse(res=>res.request().postDataJSON()?.op==='avatarPreview',{timeout:90000}),p.getByRole('button',{name:/^Generate (avatar|house)$/}).click()])
   const response=await r.json();assert(r.ok(),response.error)
   await p.getByText(/Preview ready/).waitFor();await this.shot(n)
   return response.patch
  }}
}
// Everything in the preview is what was saved, down to each shape.
const kept=(saved,patch)=>{for(const k of Object.keys(patch))assert.deepEqual(saved[k],patch[k],k+' was saved as previewed')}
const layers=style=>style.sculpt.map(([part])=>part)
async function flow(town,real){
 const {p,errors,click,edit,save,saved,shot}=town
 await edit('avatar')
 const lizard=await town.generate('A lizard face','lizard')
 real?assert(lizard.mask==='lizard'||lizard.sculpt?.length):assert.deepEqual(layers(lizard),['head'])
 await click('Undo preview')
 assert.equal(await p.locator('#panel [name=mask]').inputValue(),'human')
 const ride=await town.generate('A lizard face, a green suit and gold round glasses. I float on a purple cloud trailing stars.','ride')
 await save()
 const fit=await saved();kept(fit,ride)
 if(real)assert(fit.mask==='lizard'||fit.sculpt?.length)
 else{assert.deepEqual(layers(fit).sort(),['chest','head','ride']);assert(fit.sculpt.every(([,ink])=>(ink.match(/<ellipse/g)||[]).length===4),'every shape is kept')}
 assert.equal(fit.travelForm,'custom')
 await edit('house')
 const home=await town.generate('A mint green mushroom cottage with a red roof with white spots, arched windows and roses','home')
 await save();await p.reload()
 await p.waitForFunction(()=>document.querySelector('#live').contentWindow.gameReady,null,{timeout:90000})
 const house=await saved();kept(house,home)
 real?assert(house.shape==='mushroom'||house.structure?.length):assert.deepEqual(house.structure.map(([k])=>k),['house'])
 for(const k of ['mask','craft','sculpt'])assert.deepEqual(house[k],fit[k],'a new house leaves the avatar alone: '+k)
 await p.evaluate(()=>act('door',me.id));await p.waitForTimeout(1400);await shot('street')
 await click('Done')
 await edit('avatar')
 const other=await town.generate('I want a lavender axolotl head with pink gills. I ride on a giant watermelon slice.','free')
 real?assert(other.sculpt?.length||other.headArt?.length||other.rideArt?.length):assert.deepEqual(layers(other).sort(),['head','ride'])
 assert.deepEqual(errors,[])
}

test('The model on the Mac: preview, save and the live street',{timeout:160000},async t=>{
 const {folder,asked}=standIn(t),was=process.env.TOWN_STUDIO_DIR
 process.env.TOWN_STUDIO_DIR=folder
 const {localStudio}=await import('../studio-local.mjs?stand-in')
 if(was===undefined)delete process.env.TOWN_STUDIO_DIR;else process.env.TOWN_STUDIO_DIR=was
 const studio=localStudio();assert(studio,'the studio finds its model')
 await flow(await open(t,4273,studio))
 // What the town asked for: the parts, then a drawing of each, and the unfinished one again.
 assert.deepEqual(asked.map(([part])=>part),['parts','head','head','parts','head','chest','ride','house','parts','head','ride'])
 assert.match(asked[2][1],/simple colorful icon/);assert.equal(asked[1][1],'Green lizard head with a long snout and yellow slit eyes')
 assert.match(asked[7][1],/^A mint green mushroom cottage/)
})
test('Claude: preview, save and the live street',{timeout:160000},async t=>{
 const asked=[],by=new Map(cases.map(([name,,text])=>[text,name]))
 const town=await open(t,4274,chain(claudeStudio(async q=>{asked.push(q.input);assert(by.has(q.input),'only the description is sent');return replies[by.get(q.input)]}),null))
 const {p,errors,click,edit,save,saved,shot}=town,text=name=>cases.find(c=>c[0]===name)[2]
 await edit('avatar');await town.generate(text('wizard'),'claude-wizard');await click('Undo preview')
 assert.equal(await p.locator('#panel [name=mask]').inputValue(),'human')
 const axolotl=await town.generate(text('axolotl'),'claude-axolotl');await save()
 const fit=await saved();kept(fit,axolotl);assert(fit.headArt.length&&fit.rideArt.length)
 await edit('house');const teapot=await town.generate(text('teapot'),'claude-teapot');await save();await p.reload()
 await p.waitForFunction(()=>document.querySelector('#live').contentWindow.gameReady,null,{timeout:90000})
 const house=await saved();kept(house,teapot);assert.equal(house.houseArt.length,replies.teapot.parts.length)
 for(const k of ['mask','craft','headArt','rideArt'])assert.deepEqual(house[k],fit[k],'a new house leaves the avatar alone: '+k)
 await p.evaluate(()=>act('door',me.id));await p.waitForTimeout(1400);await shot('claude-street');await click('Done')
 assert.deepEqual(asked,['wizard','axolotl','teapot'].map(text));assert.deepEqual(errors,[])
})
test('The real model on this Mac',{skip:!process.env.LOCAL_MODEL,timeout:400000},async t=>{
 const {localStudio}=await import('../studio-local.mjs'),studio=localStudio();assert(studio,'no model on this Mac')
 await flow(await open(t,4275,studio),true)
})
