// "People to meet" on a phone and a computer: reasons, hiding, undo and profile changes. Made-up people only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
const shot=async(p,name,full=true)=>{if(!process.env.SHOTS)return;await p.waitForTimeout(900);await p.screenshot({path:process.env.SHOTS+'/'+name+'.png',fullPage:full})}
for(const mobile of [true,false])test('Who to meet on '+(mobile?'a phone':'a computer'),{concurrency:true},async t=>{
 const port=mobile?4240:4241,origin='http://127.0.0.1:'+port,kind='meet-'+(mobile?'phone':'computer')
 const server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']}),errors=[]
 t.after(async()=>{await browser.close();server.close()})
 const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:820},deviceScaleFactor:2})
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000)
 await p.request.post(origin+'/api',{data:{op:'login',phone:'+12025550101',code:'123456'},headers:{Origin:origin}})
 await p.goto(origin+'/#contacts')
 const box=p.locator('#screen .meetPeople'),cards=box.locator('.meetCard')
 await box.waitFor();assert.equal(await cards.count(),3)
 await box.getByText('Marigold is into Gardening, and your dream mentions “greenhouse”.').waitFor()
 await p.waitForTimeout(2500);await shot(p,kind+'-homies',false)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=(mobile?390:1366))
 await btn(p,'Hide Marigold Moon').click();await box.getByText('Marigold Moon is hidden.').waitFor()
 assert.equal(await box.getByText(/Gardening/).count(),0)
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.act),'notNowUndo')
 await shot(p,kind+'-hidden',false)
 await p.reload();await box.waitFor();assert.equal(await box.getByText(/Gardening/).count(),0)
 assert.equal(await btn(p,'Undo').count(),0);await btn(p,'Show hidden people again (1)').click();await box.getByText(/Gardening/).waitFor()
 await p.request.post(origin+'/api',{data:{op:'login',phone:'+12025550105',code:'123456'},headers:{Origin:origin}})
 await p.goto(origin+'/#town');await p.reload()
 if(mobile){await p.locator('#nearby .meetCard').waitFor();await p.waitForTimeout(6000);await p.locator('#nearby').scrollIntoViewIfNeeded();await shot(p,kind+'-town',false)
  await btn(p,'See all').click();await cards.first().waitFor();await p.goto(origin+'/#town');await p.locator('#nearby').getByRole('button',{name:/Say wassup/}).click();await p.getByLabel('Add a message (optional)').waitFor()}
 // Someone new with nothing filled in is told how to start.
 await p.request.post(origin+'/api',{data:{op:'login',phone:'+12025550100',code:'123456'},headers:{Origin:origin}})
 await p.request.post(origin+'/api',{data:{op:'profile',profile:{name:'New Neighbour',tags:[]}},headers:{Origin:origin}})
 await p.goto(origin+'/#contacts');await p.reload();await box.getByText(/Add a few interests/).waitFor();await shot(p,kind+'-empty',false)
 assert.deepEqual(errors,[])
})
