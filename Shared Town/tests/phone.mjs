// Chrome sees an isolated HTTPS origin. Every request is intercepted and served
// from loopback. No external account, phone, credentials or network is involved.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {phoneDemo} from '../town.mjs'

test('Phone rehearsal with fictional SMS, failed delivery, retries, deep link and restart',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rehearsal-'))
 t.after(()=>rmSync(root,{force:true,recursive:true}))
 const list=join(root,'allowed'),origin='https://town.example.invalid'
 const alice=phoneDemo(1),ben=phoneDemo(2)
 writeFileSync(list,alice+'\n'+ben)
 Object.assign(process.env,{TOWN_ALLOWLIST:list,TWILIO_ACCOUNT_SID:'stub',TWILIO_SERVICE_SID:'stub',TWILIO_AUTH_TOKEN:'stub',TWILIO_VERIFY_SID:'stub'})
 const inbox=[],delivery=[],codes=new Map()
 let fail=false,clock=0
 const transport=async(path,{To,Code,Body})=>{
  if(path.endsWith('/Verifications')){
   codes.set(To,{issued:clock,value:'452831'})
   inbox.push({To,Body:'Town code 452831'})
   return {}
  }
  if(path.endsWith('/VerificationCheck')){
   const x=codes.get(To)
   if(!x||x.value!==Code||clock-x.issued>=600000)return {status:'pending'}
   codes.delete(To)
   return {status:'approved'}
  }
  if(fail)throw Error('Simulated failure')
  delivery.push({To,Body})
  return {}
 }
 let server
 async function start(){
  server=createTown({origin,transport,path:join(root,'trial.db')})
  server.listen(0,'127.0.0.1');await once(server,'listening')
 }
 await start()
 t.after(()=>server.close())
 const url=()=> 'http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const page=await ctx.newPage(),phone=await ctx.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url())
  if(u.origin!==origin)return route.abort()
  const response=await fetch(url()+u.pathname+u.search,{method:req.method(),headers:{origin,cookie:(await req.allHeaders()).cookie||'','content-type':'application/json'},body:req.postDataBuffer()||undefined})
  const headers=Object.fromEntries(response.headers)
  for(const h of ['connection','keep-alive','transfer-encoding'])delete headers[h]
  await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())})
 })
 const showTexts=async()=>{
  await phone.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#112733;color:#ffecce;padding:22px;font:16px/1.5 system-ui}p{background:#e4efe8;color:#143732;padding:18px;border-radius:18px;overflow-wrap:anywhere}a{color:#134b9f}</style><h2>Test phone</h2>Fictional messages')
  await phone.evaluate(texts=>{
   for(const text of texts){
    const row=document.createElement('p')
    for(const part of text.split(/(https:\/\/\S+)/g)){
     if(part.startsWith('https://')){const a=document.createElement('a');a.href=part;a.textContent='Open in Homies Town';row.append(a)}
     else row.append(part)
    }
    document.body.append(row)
   }
  },inbox.filter(m=>m.To===ben).map(m=>m.Body))
 }
 let cookie=''
 async function post(body){
  const r=await fetch(url()+'/api',{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify(body)})
  assert.equal(r.status,200)
  if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return r.json()
 }
 await post({op:'code',phone:alice})
 await post({op:'login',phone:alice,code:'452831'})
 const jpeg=await page.evaluate(()=>document.createElement('canvas').toDataURL('image/jpeg'))
 const a=await post({op:'profile',profile:{name:'Robin',tags:['Art']},photo:jpeg})
 await page.goto(origin+'/#inbox')
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await page.getByLabel('Mobile number').fill(ben)
 await page.locator('[name=introTexts]').check()
 await click('Get a code')
 await page.getByLabel(/Code for/).waitFor()
 await showTexts()
 clock+=601000
 await page.getByLabel(/Code for/).fill('452831')
 await page.getByText(/Check your code/).waitFor()
 await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api'&&r.request().postDataJSON()?.op==='code'),click('Send again')])
 await showTexts()
 assert.equal(await phone.locator('p').count(),2)
 const code=(await phone.locator('p').last().innerText()).slice(-6)
 await page.getByLabel(/Code for/).fill(code)
 await page.getByLabel('Display name').fill('Perry')
 await click('Continue');await click('Continue');await click('Art')
 await click('Finish')
 await click('Text alerts')
 for(const key of ['talk','chat','intro'])assert(await page.locator('input[name='+key+']').isChecked())
 await page.locator('[name=prank]').check()
 await click('Save preferences')
 await page.locator('#panel').waitFor({state:'hidden'})
 const b=(await post({op:'seen'})).people.find(p=>p.name==='Perry')
 await post({op:'gift',to:b.id,variant:'book'})
 assert.equal(delivery.length,0)
 fail=true
 await post({op:'prank',to:b.id,variant:'ducks'})
 fail=false
 assert.equal(delivery.length,0)
 await page.reload()
 await page.getByText(/Duck parade prank/).waitFor()
 await post({op:'prefs',prefs:{talk:true}})
 await post({op:'wassup',to:b.id,body:'Fancy a gallery visit?'})
 assert.equal(delivery.length,1)
 assert(!delivery[0].Body.includes(alice))
 assert(!delivery[0].Body.includes('gallery'))
 // Stop polling on the first tab before restarting the synthetic transport.
 await page.close()
 await new Promise(r=>server.close(r));await start()
 inbox.push(...delivery.splice(0))
 await showTexts()
 if(process.env.SHOTS)await phone.screenshot({path:process.env.SHOTS+'/simulated.jpg'})
 await phone.getByRole('link').click()
 await phone.getByRole('heading',{name:'Robin'}).waitFor({timeout:12000})
 assert(phone.url().endsWith('#person/'+a.me))
 await phone.getByText(/Fancy a gallery visit/).waitFor()
 await phone.locator('.hero img.face').evaluate(im=>im.decode())
 await phone.getByRole('button',{name:'Say wassup back'}).click()
 await phone.locator('dialog').getByRole('button',{name:'Say wassup back'}).click()
 await phone.getByText('You said wassup to Robin').waitFor({timeout:12000})
 assert.equal(delivery.length,1);assert.equal(delivery[0].To,alice)
 for(const m of delivery)assert(![alice,ben].some(n=>m.Body.includes(n)))
 assert.deepEqual(errors,[])
})
