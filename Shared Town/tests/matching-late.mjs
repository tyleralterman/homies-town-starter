// npm run build && node --test tests/matching-late.mjs
// The files that work out what people share can be slow. Nothing may wait for them, and
// nothing that's open may be disturbed when they arrive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {phoneDemo} from '../town.mjs'
let server,browser,origin
test.before(async()=>{
 server=createTown({demo:true,port:14733});server.listen(14733,'127.0.0.1');await once(server,'listening');origin='http://127.0.0.1:14733'
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
})
test.after(async()=>{await browser?.close();server?.close()})
async function open(t,hash='',serve=r=>r.continue()){
 const c=await browser.newContext({viewport:{width:402,height:714}}),p=await c.newPage();let let_go
 const held=new Promise(done=>{let_go=done})
 t.after(()=>c.close());p.setDefaultTimeout(15000)
 for(const n of [1,2]){
  await c.request.post(origin+'/api',{headers:{origin},data:{op:'login',phone:phoneDemo(n),code:'123456'}})
  const v=await(await c.request.get(origin+'/api')).json(),me=v.people.find(x=>x.id===v.me)
  await c.request.post(origin+'/api',{headers:{origin},data:{op:'profile',profile:{...me,tags:n===1?['Perfume making','Tea']:['Scent design','Chess']}}})
  if(n===1){await c.request.post(origin+'/api',{headers:{origin},data:{op:'logout'}});await c.clearCookies()}
 }
 await p.route('**/map.html',r=>r.fulfill({contentType:'text/html',body:'<main></main><div id="tools"></div>'}))
 await p.route('**/suggestions.js',async r=>{await held;await serve(r)})
 await p.goto(origin+'/'+hash,{waitUntil:'commit'})
 await p.waitForFunction(()=>typeof me==='object'&&me)
 return {p,let_go}
}
test('An editor opened straight away stays open',async t=>{
 const {p,let_go}=await open(t);await p.evaluate(()=>act('edit','avatar'))
 await p.locator('#art').waitFor();await p.evaluate(()=>{document.querySelector('#art').marked=true})
 await p.waitForTimeout(1600);let_go();await p.waitForFunction(()=>window.sharedInterests);await p.waitForTimeout(300)
 assert(await p.evaluate(()=>document.querySelector('dialog[open] #art')?.marked),'the editor closed or was drawn again')
})
test('The list shows without waiting, and only the shared lines are filled in later',async t=>{
 const {p,let_go}=await open(t,'#contacts'),search=p.locator('#search')
 await p.locator('#results .homieCard').first().waitFor({timeout:5000});assert.equal(await p.getByText('Both into').count(),0)
 await search.focus();await p.evaluate(()=>{document.querySelector('#results .homieCard').marked=true})
 let_go();await p.getByText('Both into Perfume').first().waitFor()
 assert(await p.evaluate(()=>document.querySelector('#results .homieCard').marked&&document.activeElement.id==='search'))
 assert.equal(await p.locator('[data-likes]').count(),0)
})
test('The town works without them',async t=>{
 const {p,let_go}=await open(t,'#contacts',r=>r.abort());let_go()
 await p.locator('#results .homieCard').first().waitFor();assert.equal(await p.getByText('Both into').count(),0)
})
