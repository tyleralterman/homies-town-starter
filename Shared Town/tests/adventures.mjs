// The Inbox item about your avatar and a friend's, on a computer and a phone.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const port=4951,origin='http://127.0.0.1:'+port,shots=process.env.SHOTS
test('A shared moment lights the dot, names the friend, and leads to them',async t=>{
 // The town's own hourly round, run now instead of in an hour.
 const real=globalThis.setInterval;let round
 globalThis.setInterval=(f,ms,...a)=>{if(ms===3600000)round??=f;return real(f,ms,...a)}
 const server=createTown({demo:true,port});globalThis.setInterval=real
 server.listen(port,'127.0.0.1');await once(server,'listening')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});t.after(async()=>{await browser.close();server.close();server.closeAllConnections()})
 const open=async(n,opts)=>{const p=await browser.newPage(opts);p.setDefaultTimeout(20000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));await p.request.post(origin+'/api',{headers:{Origin:origin},data:{op:'login',phone:'+1202555010'+n,code:'123456'}});await p.goto(origin+'/#contacts');return p}
 const pages=[await open(1,{viewport:{width:1200,height:800}}),await open(2,{viewport:{width:375,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2})]
 for(const p of pages){await p.locator('nav').first().waitFor();assert.equal(await p.locator('nav .dot').count(),0)}
 round();round()
 for(const [i,p] of pages.entries()){
  const shot=n=>shots&&p.screenshot({path:shots+'/a-'+(i?'phone':'desk')+'-'+n+'.png'})
  await p.reload();await p.locator('nav .dot').waitFor();await shot('1-dot')
  await p.evaluate(()=>{location.hash='inbox'});await p.locator('.letter').waitFor();await p.waitForTimeout(800);await shot('2-inbox')
  assert.equal(await p.locator('.letter').count(),1)
  assert.match(await p.locator('.letter b').innerText(),/^[A-Z].+ with [A-Z]\w+ [A-Z]\w+$/)
  assert.deepEqual(await p.locator('.letter .row button').allTextContents(),['Say wassup'])
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.locator('nav .dot').waitFor({state:'detached'})
  const friend=(await p.locator('.letter b').innerText()).split(' with ').at(-1)
  await p.locator('.letterWho').click();await p.locator('.homieHero h1').getByText(friend).waitFor();await shot('3-friend')
  await p.goBack();await p.locator('.letter').getByRole('button',{name:'Say wassup'}).click();await p.getByLabel('Add a message (optional)').waitFor();await shot('4-wassup')
  assert.deepEqual(p.errors,[])
 }
})
