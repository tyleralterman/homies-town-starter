// npm run build && BROWSER_CHANNEL=chrome node --test tests/earlier.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
for(const [width,height] of [[390,844],[1280,800]])test('Switch back to an earlier house and avatar at '+width,async t=>{
 const port=14693,origin='http://127.0.0.1:'+port
 const castle={structure:[],houseArt:[],shape:'castle',paint:'#8a6fb0',roof:'#3b2a5c',finial:'flag'}
 const server=createTown({demo:true,port,interpret:async(_,mode)=>mode==='house'?castle:{mask:'robot',maskColor:'#7799aa'}})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const phone=width<600
 const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
 p.setDefaultTimeout(20000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const shot=async name=>{if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/'+name+'-'+width+'.png'})}}
 const mine=()=>p.evaluate(async()=>{const v=await(await fetch('/api')).json();return v.people.find(x=>x.id===v.me)})
 const save=async()=>{await click('Save changes');await p.locator('#panel').waitFor({state:'hidden'})}
 const open=async kind=>{await p.evaluate(kind=>act('edit',kind),kind);await p.locator('.shelf :is(summary,small:not([hidden]))').first().waitFor()}
 const tiles=p.locator('.shelfGrid button')
 const spread=async()=>{await p.locator('.shelf summary').click();await p.waitForFunction(()=>[...document.querySelectorAll('.shelfGrid img')].every(i=>i.src&&i.complete&&i.naturalWidth))}
 await p.goto(origin)
 await p.evaluate(async()=>{await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'login',phone:'+12025550101',code:'123456'})})})
 await p.reload();await p.locator('#top').waitFor()
 const before=await mine()

 await open('house')
 assert.match(await p.locator('.shelf').innerText(),/kept here/)
 await p.locator('[name=prompt]').fill('A lilac castle')
 await click('Generate house');await p.getByText('Preview ready.').waitFor()
 await p.locator('[name=house]').fill('Lilac Keep')
 await save()
 assert.equal((await mine()).style.shape,'castle')

 await open('house');await spread();await shot('house')
 assert.equal(await tiles.count(),2)
 assert.equal(await tiles.first().getAttribute('aria-pressed'),'true')
 assert.equal(await tiles.first().evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(220, 239, 228)')
 assert.equal(new Set(await tiles.locator('img').evaluateAll(a=>a.map(i=>i.src))).size,2)
 await tiles.nth(1).click()
 assert.equal(await tiles.nth(1).getAttribute('aria-pressed'),'true')
 assert.equal(await p.locator('[name=house]').inputValue(),before.house)
 assert.equal(await p.locator('[data-undo]').isVisible(),false)
 await shot('house-chosen')
 // Looking is free. Closing without saving keeps the castle.
 await click('Close');await click('Discard changes')
 assert.equal((await mine()).style.shape,'castle')
 await open('house');await spread();await tiles.nth(1).click();await save()
 const back=await mine()
 assert.deepEqual(back.style,before.style);assert.equal(back.house,before.house)
 await p.reload()
 await open('house');await spread()
 assert.match(await tiles.nth(1).innerText(),/Lilac Keep/)
 await click('Close')

 await open('avatar')
 await p.locator('[name=prompt]').fill('A robot head')
 await click('Generate avatar');await p.getByText('Preview ready.').waitFor();await save()
 await open('avatar');await spread();await shot('avatar')
 await tiles.nth(1).click();await save()
 assert.deepEqual((await mine()).style,before.style)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
})
