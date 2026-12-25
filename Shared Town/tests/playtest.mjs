import {createTown} from '../server.mjs'
import {randomBytes} from 'node:crypto'
import {chromium} from 'playwright'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Guest invites are single use and cannot access test seats, SMS or numbers',async t=>{
 const keys=[1,2].map(()=>randomBytes(24).toString('base64url'))
 const origin='https://trial.invalid',invites=new Set(keys)
 const server=createTown({origin,invites})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const join=async(key,name)=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844}})
  const p=await ctx.newPage()
  p.setDefaultTimeout(12000)
  await ctx.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url())
   if(u.origin!==origin)return route.abort()
   const response=await fetch(url+u.pathname,{method:r.method(),headers:{origin,cookie:(await r.allHeaders()).cookie||'','content-type':'application/json'},body:r.postDataBuffer()||undefined})
   const headers=Object.fromEntries(response.headers)
   for(const k of ['connection','keep-alive','transfer-encoding'])delete headers[k]
   await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())})
  })
  await p.goto(origin+'/#invite/'+key)
  await p.getByText('Join the playtest').click()
  await p.getByLabel('Display name').fill(name)
  await p.getByText('Continue',{exact:true}).click()
  await p.getByText('Continue',{exact:true}).click()
  await p.getByRole('button',{name:'Music',exact:true}).click()
  await p.getByText('Finish',{exact:true}).click()
  await p.locator('#top').waitFor()
  assert(!await p.getByText('Switch sides').count())
  return p
 }
 const a=await join(keys[0],'Raven'),b=await join(keys[1],'Blue')
 const call=async(p,body)=>p.evaluate(async body=>(await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json(),body)
 const state=p=>p.evaluate(async()=>(await fetch('/api')).json())
 const alice=await state(a),bob=await state(b)
 assert.equal(alice.people.length,2)
 assert.equal(invites.size,0)
 assert((await call(a,{op:'login',phone:'+12025550101',code:'123456'})).error)
 const reuse=await fetch(url+'/api',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({op:'join',invite:keys[0]})})
 assert.equal(reuse.status,403)
 await a.reload();await a.evaluate(()=>go('contacts'));await a.locator('.meetPeople [data-act=wassup]').first().waitFor();await a.evaluate(()=>act('meet',document.querySelector('.meetPeople [data-act=wassup]').dataset.id))
 await a.locator('.meeting h2').getByText('Blue').waitFor()
 await a.locator('.meeting .personTitle').click()
 await a.locator('main').getByRole('button',{name:'Say wassup',exact:true}).filter({visible:true}).first().click()
 await a.locator('dialog').getByRole('button',{name:'Say wassup',exact:true}).click()
 await a.getByText('You said wassup to Blue').waitFor()
 await b.goto(origin+'/#inbox')
 await b.reload()
 await b.getByText('Say wassup back',{exact:true}).click()
 await b.locator('dialog').getByRole('button',{name:'Say wassup back'}).click()
 await b.getByText(/You said wassup to/).waitFor()
 assert.equal((await state(a)).people.find(x=>x.id===bob.me).talk,'open')
 for(const p of [a,b])assert(!(await state(p)).people.some(x=>x.number||x.phone))
})
