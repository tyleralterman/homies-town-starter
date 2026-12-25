import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {once} from 'node:events'

test('Meet selects a relevant new neighbour and the profile stays on the map',async t=>{
 const port=4392,origin='http://127.0.0.1:'+port
 const server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const p=await browser.newPage({viewport:{width:1320,height:844}})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 await p.goto(origin);await p.locator('summary').first().click();await click('Juniper')
 await p.waitForFunction(()=>document.querySelector('#live').contentWindow.gameReady)
 await p.evaluate(()=>go('contacts'));await p.evaluate(n=>act('meet',document.querySelectorAll('.meetPeople [data-act=wassup]')[n].dataset.id),0)
 const card=p.locator('.meeting'),title=card.locator('h2')
 await card.waitFor()
 const first=await title.textContent()
 assert.match(first,/Pip Finch|Marigold Moon|Otter Reed/)
 assert(await card.locator('.htChip').count())
 await p.waitForTimeout(710);await shot('meeting-approach')
 await p.waitForTimeout(1460);await shot('meeting-complete')
 await p.locator('[data-act=waveTogether]').click();await click('View profile')
 await p.locator('#meetDetails').waitFor()
 assert(!p.url().includes('person/'))
 await click('Say wassup')
 await p.getByLabel('Add a message (optional)').fill('Want to try a class together?')
 await shot('intro-request')
 await p.locator('dialog').getByRole('button',{name:'Close'}).click()
 await p.evaluate(()=>go('contacts'));await p.evaluate(n=>act('meet',document.querySelectorAll('.meetPeople [data-act=wassup]')[n].dataset.id),1)
 await p.waitForFunction(n=>document.querySelector('.meeting h2')?.textContent!==n,first)
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(1900);await shot('meeting-mobile')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const state=await (await p.request.get(origin+'/api')).json()
 assert(state.people.every(u=>!u.talk))
 assert.deepEqual(errors,[])
})
