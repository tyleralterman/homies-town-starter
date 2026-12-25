import {createTown,digits} from '../server.mjs'
import {localStudio} from '../studio-local.mjs'
import {chromium} from 'playwright'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Component previews and profile on a phone',{skip:!localStudio()},async t=>{
 for(const n of ['12025550100','2025550100','+1 (202) 555-0100'])assert.equal(digits(n),'+12025550100')
 assert.equal(digits('0044 7700 900000'),'+447700900000')
 const port=4279,origin='http://127.0.0.1:'+port
 const server=createTown({demo:true,port,interpret:localStudio()})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 t.after(async()=>{await browser.close();server.close()})
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>console.error(e.message))
 p.setDefaultTimeout(12000)
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 await p.goto(origin);await click('Show demo code');await p.getByLabel(/Code for/).fill('123456')
 await p.getByLabel('Display name').fill('Aster');await click('Continue')
 await p.locator('#studio canvas').waitFor()
 await p.locator('summary').filter({hasText:'Body'}).click();await p.getByLabel('Body type').selectOption('female');await p.getByLabel('Height').selectOption('taller')
 await shot('ht-body')
 const generate=async(text,file)=>{
  // The avatar's words live behind their own tab on a first visit.
  const words=p.locator('details:not([open])>summary').filter({hasText:'Describe',visible:true});if(await words.count())await words.click()
  const panel=p.locator('.designer:visible')
  await panel.locator('textarea').fill(text)
  const [resp]=await Promise.all([p.waitForResponse(r=>r.request().postDataJSON()?.op==='avatarPreview',{timeout:95000}),panel.getByText(/^Generate/).click()])
  const r=await resp.json();console.log(file,JSON.stringify(r).slice(0,300))
  assert(resp.ok());await panel.getByText(/Preview ready/).waitFor()
  await p.locator('#studio').scrollIntoViewIfNeeded()
  await p.waitForTimeout(360);await shot(file)
  return r.patch
 }
 const devil=await generate('Make me a devil with fire coming off of me and red skin','ht-devil')
 assert.equal(devil.mask,'devil');assert.equal(devil.skin,'#dc342d');assert.equal(devil.aura,'flames');assert.equal(devil.travelForm,'walk')
 await click('Undo preview')
 const a=await generate('An astronaut helmet and spider legs','ht-astronaut')
 assert.equal(a.legs,'spider');assert.equal(a.mask,'helmet')
 const b=await generate('A galaxy face and robot wheel legs','ht-galaxy')
 assert.equal(b.legs,'wheels');assert.equal(b.mask,'galaxy')
 await click('Preview house')
 const c=await generate('A shell house on the back of a giant dog','ht-dog')
 assert.equal(c.shape,'shell');assert.equal(c.foundation,'dog')
 await click('Continue');await click('Dance');await click('Finish');await p.locator('[data-act=account]').click()
 await p.getByText('Settings',{exact:true}).click();await click('Page colours');await p.getByLabel('Page colours').selectOption('Lilac')
 await click('Save changes');await p.locator('section.hero.lilac').waitFor()
 await p.reload();await p.locator('section.hero.lilac').waitFor();await p.waitForTimeout(500);await shot('ht-me')
 const data=await (await p.request.get(origin+'/api')).json()
 assert.equal(data.people.find(m=>m.id===data.me).style.foundation,'dog')
 const gift=await (await p.request.post(origin+'/api',{headers:{origin},data:{op:'giftPreview',description:'a pet dragon with the legs of a spider'}})).json()
 console.log(gift);assert.equal(gift.design.icon,'🐉');assert.match(gift.design.name,/spider/i)
})
