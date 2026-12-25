import {scenery} from './Group scenery.mjs'
import {createTown} from './Shared Town/server.mjs'
import {groupBook,controlPanel} from './Group pilot.mjs'
import {chromium} from './Shared Town/node_modules/playwright/index.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
// The town reads its pages from its own folder, so this works from wherever it is started.
process.chdir(new URL('./Shared Town/',import.meta.url).pathname.replaceAll('%20',' '))
const origin='https://trial.invalid',queue=[],guestMail=groupBook(origin,async(...args)=>queue.push(args))
const record={id:'opaque-reference',sourceKey:'sample',house:'Nest',name:'Fictional Raven',tags:['Music'],style:{look:9,travelForm:'selkie',locks:'#232323'},privateNote:'DO NOT SHOW'}
guestMail.scenery=scenery(guestMail,[record,...Array.from({length:8},(_,i)=>({...record,name:'hidden '+i,sourceKey:'test-'+i,id:'test-'+i}))])
const server=createTown({origin,invites:guestMail.invites,guestMail}),host=controlPanel(async send=>{assert(send);return guestMail},()=>[record],async()=>async()=>{})
for(const x of [server,host]){x.listen(0,'127.0.0.1');await once(x,'listening')}
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 phone.on('pageerror',e=>console.error(e.message));phone.setDefaultTimeout(7500)
 await phone.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url())
  if(u.origin!==origin)return route.abort()
  const response=await fetch(url+u.pathname,{method:req.method(),headers:{origin,cookie:(await req.allHeaders()).cookie||'','content-type':'application/json'},body:req.postDataBuffer()||undefined})
  const headers=Object.fromEntries(response.headers)
  for(const k of ['connection','keep-alive','transfer-encoding'])delete headers[k]
  await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())})
 })
 const link=guestMail.link,invite=link.split('/').pop()
 await phone.goto(link)
 await phone.getByLabel('Your email').fill('raven@example.invalid')
 await phone.getByText('Email me a code').tap()
 const latest=()=>queue.at(-1)[2].match(/[0-9]{6}/)[0]
 await phone.getByLabel('Email code').waitFor()
 const original=latest()
 await phone.getByLabel('Email code').fill(original)

 await phone.locator('#claimName').fill('Rav')
 await phone.getByText('Fictional Raven',{exact:true}).tap()
 await phone.getByText('House',{exact:true}).tap()
 await phone.getByText('Yes, that’s me').tap()
 await phone.getByText('Continue',{exact:true}).tap()
 await phone.getByText('Continue',{exact:true}).tap()
 await phone.getByText('Finish',{exact:true}).tap()
 const api=()=>phone.evaluate(async()=>await (await fetch('/api')).json())
 await phone.locator('#top').waitFor()
 const a=await api()
 assert.equal(a.people[0].style.travelForm,'selkie');assert.equal(a.people[0].house,'');assert(!a.canClaim)
 const frame=phone.frameLocator('#live')
 await phone.waitForFunction(()=>document.querySelector('#live').contentWindow.mapTool)
 await frame.locator('[data-maptool=mapSearch]').tap()
 await phone.locator('#mapQuery').fill('rav')
 await phone.locator('#mapMatches button').first().tap()
 await frame.locator('[data-maptool=tea]').tap()
 await frame.locator('#teahouse').getByRole('button',{name:'Close',exact:true}).tap()
 await frame.locator('[data-maptool=discover]').tap()
 await frame.locator('#card').waitFor()
 console.log('mobile claims, fox, house and map controls passed')
}finally{await browser.close();host.close();server.close()}
