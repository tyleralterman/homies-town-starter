// npm run build && BROWSER_CHANNEL=chrome node --test tests/wardrobe.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'

for(const [width,height] of [[390,844],[1280,800]])test('Fitting room from first visit through reload at '+width,async t=>{
 const port=14687,origin='http://127.0.0.1:'+port
 const server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const phone=width<600
 const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:phone?'reduce':'no-preference'})
 p.setDefaultTimeout(15000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const button=name=>p.getByRole('button',{name,exact:true})
 const click=name=>phone?button(name).tap():button(name).click()
 const caption=p.locator('.lookName strong')
 const check=async name=>{
  assert.equal(await caption.textContent(),name)
  assert.equal((await p.locator('.outfits [aria-pressed=true]').textContent()).trim(),name)
  assert.equal(await p.locator('select[name=look] option:checked').textContent(),name)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   document.querySelector('#art').getBoundingClientRect().top>=0&&
   document.querySelector('.outfits').getBoundingClientRect().top<innerHeight))
 }
 await p.goto(origin)
 await click('Show demo code')
 await p.getByLabel(/Code for/).fill('123456')
 await p.getByLabel('Display name').fill('Jelly')
 await click('Continue')
 await caption.waitFor()
 assert.equal(await p.locator('.outfits svg').count(),30)
 await p.locator('summary').filter({hasText:'Outfit'}).click();await click('Sorbet shirt')
 await click('Previous outfit');await check('Anemone dress')
 await click('Next outfit');await check('Sorbet shirt')
 await button('Sorbet shirt').press('ArrowRight');await check('Sun king suit')
 await click('Preview house');assert(await caption.isHidden())
 await click('Preview avatar');await check('Sun king suit')
 await click('Continue');await click('Music');await click('Games');await click('Finish')
 await p.waitForTimeout(400);await p.evaluate(()=>act('edit','avatar'));await caption.waitFor();await p.locator('summary').filter({hasText:'Outfit'}).click();await check('Sun king suit')
 await click('Polaris puffer');await check('Polaris puffer')
 await click('Close');await click('Discard changes')
 await p.waitForTimeout(400);await p.evaluate(()=>act('edit','avatar'));await p.locator('summary').filter({hasText:'Outfit'}).click();await check('Sun king suit')
 await p.getByLabel('Clothing').selectOption('16')
 await check('Marina jumpsuit')
 await p.getByText('Body',{exact:true}).click()
 await p.getByRole('combobox',{name:'Height'}).selectOption('taller')
 await p.getByRole('combobox',{name:'Build'}).selectOption('broad')
 await click('Save changes');await p.locator('#panel').waitFor({state:'hidden'})
 await p.reload();await p.evaluate(()=>act('edit','avatar'));await caption.waitFor()
 await p.locator('summary').filter({hasText:'Outfit'}).click();await check('Marina jumpsuit')
 assert.equal(await p.locator('[name=height]').inputValue(),'taller')
 assert.equal(await p.locator('[name=build]').inputValue(),'broad')
 assert.deepEqual(errors,[])
})
