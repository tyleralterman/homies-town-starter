// Both sides of a wassup in two browsers: a computer and a phone.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const port=4941,origin='http://127.0.0.1:'+port,shots=process.env.SHOTS
test('Say wassup, wassup back, write back, prank with a message, and block',async t=>{
 const server=createTown({demo:true,port});server.listen(port,'127.0.0.1');await once(server,'listening')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});t.after(async()=>{await browser.close();server.close();server.closeAllConnections()})
 const open=async(n,opts)=>{const p=await browser.newPage(opts);p.setDefaultTimeout(20000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));await p.request.post(origin+'/api',{headers:{Origin:origin},data:{op:'login',phone:'+1202555010'+n,code:'123456'}});await p.goto(origin);await p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:60000});return p}
 const [a,b]=await Promise.all([open(1,{viewport:{width:1200,height:800}}),open(2,{viewport:{width:375,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2})])
 const shot=(p,n)=>shots&&p.screenshot({path:shots+'/w-'+n+'.png'}),btn=(p,name)=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first()
 const to=async(p,name)=>{await p.evaluate(n=>{location.hash='person/'+people.find(q=>q.name===n).id},name);await p.locator('.homieHero h1').getByText(name).waitFor();await p.waitForTimeout(400)}
 await to(a,'Pip Finch');await btn(a,'Say wassup').click();await a.getByLabel('Add a message (optional)').waitFor();await shot(a,'1-send')
 await a.locator('dialog').getByRole('button',{name:'Say wassup',exact:true}).click()
 const said=a.frameLocator('#live').locator('#saying');await said.waitFor();assert.equal(await said.innerText(),'wassup');await a.waitForTimeout(700);await shot(a,'2-scene');await a.getByText('You said wassup to Pip').waitFor()
 await b.evaluate(()=>{location.hash='inbox'});await b.locator('.letter').getByText('Juniper Fox says wassup',{exact:true}).waitFor({timeout:30000});await b.waitForTimeout(500);await shot(b,'3-inbox')
 assert.deepEqual(await b.locator('.letter .row button').allTextContents(),['Say wassup back'])
 await btn(b,'Say wassup back').tap();await b.getByLabel('Add a message (optional)').fill('Tea <i>today</i>?');await shot(b,'4-back');await b.locator('dialog').getByRole('button',{name:'Say wassup back'}).tap()
 await b.frameLocator('#live').locator('#saying').waitFor();await b.waitForTimeout(700);await shot(b,'5-back-scene')
 await a.evaluate(()=>{location.hash='inbox'});await a.locator('.letter').getByText('Pip Finch says wassup back').waitFor({timeout:30000});await a.getByText('Tea <i>today</i>?').waitFor()
 await btn(a,'Write back').click();await a.getByLabel('Your message').fill('Yes, at four');await btn(a,'Send message').click();await a.locator('.thread .mine').getByText('Yes, at four').waitFor();await shot(a,'6-thread')
 await to(b,'Juniper Fox');await shot(b,'7-profile');await btn(b,'🎉 Prank').tap();await b.getByLabel('Add a message (optional)').fill('Quack');await shot(b,'8-prank');await btn(b,'Play prank').tap()
 await b.locator('.meeting').waitFor();await b.waitForTimeout(2500);await shot(b,'9-meeting')
 // The open conversation picks up what arrives, without closing.
 await a.locator('.thread .theirs').getByText('Quack').waitFor({timeout:30000});await btn(a,'Close').click().catch(()=>a.keyboard.press('Escape'))
 await to(a,'Pip Finch');await btn(a,'Block').click();await shot(a,'10-block');await a.locator('dialog').getByRole('button',{name:'Block',exact:true}).click();await a.getByText(/You blocked Pip/).waitFor();await shot(a,'11-blocked')
 await to(b,'Juniper Fox');await btn(b,'Say wassup').tap();await b.locator('dialog').getByRole('button',{name:'Say wassup',exact:true}).tap();await b.getByText('Juniper Fox can’t be reached right now.').waitFor();await shot(b,'12-shut')
 await btn(a,'Unblock Pip').click();await btn(a,'Say wassup').waitFor()
 // The map card offers it too.
 await a.evaluate(()=>{location.hash='town'});await a.waitForTimeout(800);await a.evaluate(()=>document.querySelector('#live').contentWindow.followKey(people.find(q=>q.name==='Kit Cloud').id));await a.waitForTimeout(1200);await shot(a,'13-card')
 assert.deepEqual([a.errors,b.errors],[[],[]])
})
