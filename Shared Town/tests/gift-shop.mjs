import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {readFileSync} from 'node:fs'
import {giftReply} from '../workshop/claude.mjs'
import {phoneDemo} from '../town.mjs'
import {giftFrom} from '../workshop/gifts.mjs'

test('Design, share, deliver, unwrap and reuse a gift from two screens',{timeout:115000},async t=>{
 const port=4296,origin='http://127.0.0.1:'+port
 // An emblem from before 3D, then a real saved 3D answer.
 const saved=JSON.parse(readFileSync('tests/claude-designs/gift-replies.json','utf8'))
 const interpret=(desc,mode)=>{assert.equal(mode,'gift');return /lighthouse/.test(desc)?giftFrom(['Telescope','🔭','🌙','🎶','Adventures','#654323'],desc):giftReply(saved['A tiny street-dancing helper elf'])}
 const server=createTown({demo:true,port,interpret})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader',...(process.env.METAL?['--use-angle=metal']:[])]})
 const errors=[]
 t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
 const post=(p,data)=>p.request.post(origin+'/api',{headers:{origin},data})
 const api=async(p,data)=>(await post(p,data)).json()
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
 const shoot=async(p,name)=>{await p.waitForTimeout(500);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})}
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const q=await browser.newPage({viewport:{width:1200,height:850}})
 for(const [page,n] of [[p,1],[q,2]]){
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(18000)
  await api(page,{op:'login',phone:phoneDemo(n),code:'123456'})
 }
 const open=async(page,name)=>{
  await page.goto(origin)
  await page.waitForFunction(()=>document.querySelector('#live').contentWindow.gameReady)
  const w=page.frameLocator('#live')
  await w.locator('summary').first().click()
  await w.locator('#find').selectOption({label:name})
  await w.locator('#memberActions button').filter({hasText:'Gift'}).click()
  await page.locator('.shop').waitFor()
 }
 await open(p,'Pip Finch')
 assert.equal(await p.locator('.shop .toy canvas').count(),9)
 await p.waitForFunction(()=>document.querySelectorAll('.shop .toy canvas.ready').length===9)
 await shoot(p,'shelf')
 await click(p,'Next gifts')
 await click(p,'Previous gifts')
 const search=p.locator('.shop input[type=search]')
 await search.fill('pocket dragon')
 assert.equal(await p.locator('.shop .htTools label').count(),1)
 await p.locator('[name=note]').fill('A secret message')
 await click(p,'Make a gift with AI')
 await p.locator('.maker textarea').fill('A tiny lighthouse in a bottle, with fireflies')
 await click(p,'Generate gift')
 await p.locator('.sample svg .flicker').first().waitFor()
 await shoot(p,'ht-lighthouse')
 const description='A tiny brass telescope that plays jazz when it sees the moon'
 await p.locator('.maker textarea').fill(description)
 const [res]=await Promise.all([p.waitForResponse(r=>r.request().postDataJSON()?.op==='giftPreview',{timeout:70000}),click(p,'Generate again')])
 const result=await res.json()
 assert(res.ok(),result.error)
 await p.locator('.sample canvas.ready').waitFor()
 const look=()=>p.locator('.sample canvas').evaluate(c=>c.toDataURL())
 const before=await look();await p.waitForTimeout(700);assert.notEqual(await look(),before,'the gift moves')
 assert.equal(await p.getByText('Change symbols').count(),0)
 await p.locator('.proof [name=color]').fill('#2a5fa8')
 assert.equal(await p.locator('.sample canvas').count(),1)
 await shoot(p,'gift-workshop')
 await p.locator('.proof [name=title]').fill('Moon jazz telescope')
 assert.equal((await api(q,{op:'giftShelf'})).gifts.length,90)
 await click(p,'Add to gifts')
 await p.locator('.shop').waitFor()
 await p.locator('.shop input:checked ~ .toy canvas.ready').waitFor();await shoot(p,'shelf-3d')
 assert.equal(await p.locator('[name=note]').inputValue(),'A secret message')
 await click(p,'Leave at the door')
 await p.getByText(/Moon jazz telescope at Pip/).waitFor()
 const shelf=await api(q,{op:'giftShelf'})
 assert.equal(shelf.gifts.length,91)
 assert(!JSON.stringify(shelf).includes('A secret message')&&!JSON.stringify(shelf).includes(description))
 const design=shelf.gifts.find(g=>g.made)
 assert.equal(design.color,'#2a5fa8');assert(design.model.parts.length>30)
 assert.equal((await post(p,{op:'addGift',design:{...design,name:'Bad shape',model:{...design.model,fx:'<b>'}}})).status(),400)
 assert.equal((await post(p,{op:'addGift',design})).status(),409)
 assert.equal((await post(p,{op:'addGift',design:{...design,name:'<img src=x>'}})).status(),400)
 await q.goto(origin+'/#inbox')
 await q.locator('button').filter({hasText:'present is waiting'}).click()
 await q.evaluate(()=>document.addEventListener('giftburst',()=>{window.burst=true}))
 await click(q,'🎁 Unwrap')
 if(process.env.SHOTS)for(let i=0;i<8;i++){await q.locator('dialog .unwrap').screenshot({path:process.env.SHOTS+'/unwrap-'+i+'.png'});await q.waitForTimeout(140)}
 await q.locator('.unwrap canvas.ready').waitFor();await q.waitForFunction(()=>window.burst)
 await q.locator('dialog').getByText('A secret message').waitFor()
 await q.locator('dialog').getByText(/Moon jazz telescope from Juniper/).waitFor()
 await shoot(q,'gift-open')
 await click(q.locator('dialog'),'Done')
 await open(q,'Juniper Fox')
 await q.locator('.shop select').selectOption({label:'Made in town'})
 assert.equal(await q.locator('.shop input:checked').inputValue(),design.id)
 assert.equal(await q.locator('[name=note]').inputValue(),'')
 await click(q,'Leave at the door')
 await q.getByText(/Moon jazz telescope at Juniper/).waitFor()
 const me=await (await p.request.get(origin+'/api')).json()
 assert.equal(me.parcel.variant,design.id);assert.equal(me.parcel.body,'')
 // A ready-made gift comes out of its wrapping in 3D too.
 const third=await browser.newContext(),r=await third.newPage(),{me:pip}=await (await q.request.get(origin+'/api')).json()
 await api(r,{op:'login',phone:phoneDemo(3),code:'123456'});assert((await post(r,{op:'gift',to:pip,variant:'teddy-bear',body:'Hug'})).ok());await third.close()
 await q.goto(origin+'/?again#inbox');await q.locator('button').filter({hasText:'present is waiting'}).click();await click(q,'🎁 Unwrap')
 await q.locator('.unwrap canvas.ready').waitFor();await q.locator('dialog').getByText(/Teddy bear from/).waitFor();await q.waitForTimeout(2500);await shoot(q,'ready-open')
 await click(q.locator('dialog'),'Done')
 // Once no gift is on screen, the phone gets its graphics memory back.
 await q.waitForFunction(()=>!Gift3D.info().on,null,{timeout:9000})
})
