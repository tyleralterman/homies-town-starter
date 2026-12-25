// Optional browser regression, like first-visit.mjs. Tiny screens, long names and slow connections.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
test('Tiny screens, long names and slow connections',async t=>{
 const port=4233,origin='http://127.0.0.1:'+port,server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL});t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true}),button=name=>page.getByRole('button',{name,exact:true})
 page.setDefaultTimeout(20000);await page.goto(origin)
 await button('Show demo code').click();await page.getByLabel(/Code for/).fill('123456');await page.getByLabel('Display name').fill('Bo Wolfeschlegelsteiner');await button('Continue').click()
 for(const width of [320,260]){
  await page.setViewportSize({width,height:568});const box=await button('Continue').boundingBox()
  assert(box.width>150&&box.height<60,'Continue is one readable line at '+width+': '+JSON.stringify(box))
 }
 // The button that was pressed shows the town is still working on it.
 await button('Continue').click();await button('Music').click()
 await page.route('**/api',async r=>{await new Promise(f=>setTimeout(f,1500));await r.continue()})
 await button('Finish').click();await page.locator('button.primary:is([aria-busy=true],.waiting)').waitFor({timeout:1200})
 await page.locator('#top').waitFor();await page.unroute('**/api')
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:800});await page.locator('#top').getByRole('button',{name:/Me$/}).or(page.locator('#top').getByRole('link',{name:/Me$/})).first().click()
  const h=page.locator('.homieHero h1');await h.waitFor()
  const lines=await h.evaluate(e=>{const r=document.createRange(),n=e.firstChild,at=n.data.indexOf('Wolfe');r.setStart(n,at);r.setEnd(n,n.length);return r.getClientRects().length})
  assert.equal(lines,1,'a long name is not broken in the middle at '+width)
 }
})
