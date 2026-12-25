import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {avatarAI} from '../avatar-ai.mjs'
import {phoneDemo} from '../town.mjs'

test('one prompt, review, 3D preview, refinement, undo and save',async t=>{
 const port=4259,origin='http://127.0.0.1:'+port
 const inputs=[]
 const interpret=avatarAI('fiction',async(url,options)=>{
  const body=JSON.parse(options.body)
  inputs.push(body.input)
  assert.equal(body.store,false)
  assert.equal(body.text.format.strict,true)
  assert.equal(url,'https://api.openai.com/v1/responses')
  if(body.input==='fail')return {ok:false}
  const raw=Object.fromEntries(body.text.format.schema.required.map(k=>[k,null]))
  Object.assign(raw,body.input==='no glasses'?{glasses:false}:{style:'ringlets',height:'taller',glasses:true,shirt:'#123456'})
  return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(raw)}]}]})
 })
 const server=createTown({demo:true,port,interpret})
 server.listen(port,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 t.after(()=>browser.close())
 const page=await browser.newPage({viewport:{width:375,height:812}})
 page.setDefaultTimeout(10000)
 const post=data=>page.request.post(origin+'/api',{headers:{Origin:origin},data})
 assert.equal((await post({op:'avatarPreview',description:'hello'})).status(),401)
 const login=await (await post({op:'login',phone:phoneDemo(1),code:'123456'})).json()
 const saved=async()=>{
  const data=await (await page.request.get(origin+'/api')).json()
  return data.people.find(p=>p.id===login.me).style
 }
 const original=await saved()
 await page.addInitScript(()=>{
  window.SpeechRecognition=class{
   start(){this.onresult({results:[[{transcript:'tall with spiral curls and specs'}]]})}
   abort(){}
  }
 })
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const field=page.locator('#panel [name=prompt]')
 const ready=()=>page.getByText(/Preview ready/).waitFor()
 await page.goto(origin)
 await page.evaluate(()=>act('edit','avatar'))
 assert.equal(await page.locator('[data-mic],[data-act=apply]').count(),0)
 await field.fill('tall with spiral curls and specs')
 assert.match(await field.inputValue(),/spiral/)
 assert.deepEqual(inputs,[])
 await click('Generate avatar');await ready()
 assert.equal(await page.locator('#panel [name=height]').inputValue(),'taller')
 assert.deepEqual(await saved(),original)
 await page.waitForFunction(()=>window.previewStyle&&document.querySelector('#studio canvas')?.width>0)
 assert(await page.evaluate(()=>document.querySelector('#panel').scrollWidth<=innerWidth))
 await field.fill('no glasses');await click('Generate avatar');await ready()
 const glasses=page.locator('#panel [name=glasses]')
 assert.equal(await glasses.isChecked(),false)
 await click('Undo preview')
 assert.equal(await glasses.isChecked(),true)
 assert.equal(await field.inputValue(),'no glasses')
 await field.fill('fail');await click('Generate avatar')
 await page.getByText(/AI unavailable/).waitFor()
 await field.fill('')
 await page.setViewportSize({width:1280,height:800})
 await click('Save changes')
 await page.locator('#panel').waitFor({state:'hidden'})
 await page.reload()
 assert.deepEqual(await saved(),{...original,style:'ringlets',height:'taller',glasses:true,shirt:'#123456'})
 assert.deepEqual(inputs,['tall with spiral curls and specs','no glasses','fail'])
})
