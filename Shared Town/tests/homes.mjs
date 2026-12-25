// Homes, housemates and "looking for", edited and seen on a phone and a computer. Made-up people only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const port=4239,origin='http://127.0.0.1:'+port
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
const state=async p=>(await p.request.get(origin+'/api')).json()
const shot=async(p,name,full=true)=>{if(!process.env.SHOTS)return;await p.waitForTimeout(600);await p.screenshot({path:process.env.SHOTS+'/'+name+'.png',fullPage:full})}
for(const mobile of [true,false])test('Homes on '+(mobile?'a phone':'a computer'),async t=>{
 const server=createTown({demo:true,port});server.listen(port,'127.0.0.1');await once(server,'listening')
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}),errors=[]
 t.after(async()=>{await browser.close();server.close()})
 const open=async n=>{const p=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:820}});p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);await p.request.post(origin+'/api',{data:{op:'login',phone:'+1202555010'+n,code:'123456'},headers:{Origin:origin}});return p}
 const kind='homes-'+(mobile?'phone':'desktop'),a=await open(1),me=(await state(a)).me,mine=async()=>(await state(a)).people.find(p=>p.id===me)
 await a.goto(origin+'/#person/'+me)
 await btn(a,'Edit homes').click()
 const panel=a.locator('#panel'),second=panel.locator('[data-home="1"]')
 await btn(a,'＋ Add another home').click()
 await second.getByLabel('Home name').fill('Test Nest')
 const who=second.getByLabel('Who lives here with you?')
 await who.fill('pip');await shot(a,kind+'-pick',false)
 await btn(a,'Save changes').click();await panel.getByText(/Choose “pip”/).waitFor()
 await second.getByRole('button',{name:/Pip Finch/}).click()
 await who.fill('Tiny <b>T</b>');await second.getByRole('button',{name:/not in town/}).click()
 await who.fill('kit');await second.getByRole('button',{name:/Kit Cloud/}).click()
 await btn(a,'Remove Kit Cloud').click()
 await shot(a,kind+'-edit',false)
 await btn(a,'Save changes').click();await panel.waitFor({state:'hidden'})
 const pip=(await state(a)).people.find(p=>p.name==='Pip Finch').id
 assert.deepEqual((await mine()).homes,[{main:true,with:[]},{name:'Test Nest',with:[{id:pip,name:'Pip Finch'},{name:'Tiny <b>T</b>'}]}])
 await btn(a,'Add what you’re looking for').click()
 assert(!await panel.getByLabel('I’m at least 18').isVisible())
 await panel.getByLabel('Love').check();await btn(a,'Save changes').click();await panel.getByText(/at least 18\./).waitFor()
 await panel.getByLabel('I’m at least 18').check();await panel.getByLabel('Friends').check()
 await shot(a,kind+'-seeking',false)
 await btn(a,'Save changes').click();await panel.waitFor({state:'hidden'})
 assert.deepEqual((await mine()).seeking,['Love','Friends'])
 // The one big profile sheet holds the same things and leaves them alone when unopened.
 await btn(a,'Edit profile').click();await panel.getByLabel('About you').fill('Hello there.')
 await shot(a,kind+'-sheet',false)
 await btn(a,'Save changes').click();await panel.waitFor({state:'hidden'})
 let now=await mine();assert.equal(now.homes.length,2);assert.deepEqual(now.seeking,['Love','Friends'])
 await btn(a,'Edit profile').click();await panel.locator('[data-fold=homes] summary').click()
 await panel.locator('[name=home1]').fill('Test Nest Two')
 await panel.locator('[data-fold=seeking] summary').click();await panel.getByLabel('Wildcard').check()
 await btn(a,'Save changes').click();await panel.waitFor({state:'hidden'})
 now=await mine();assert.equal(now.homes[1].name,'Test Nest Two');assert.deepEqual(now.seeking,['Love','Friends','Wildcard'])
 await a.waitForTimeout(mobile?6000:3000);await shot(a,kind+'-mine')
 // The housemate sees it, their own page says nothing, and they can leave the list.
 const b=await open(2);await b.goto(origin+'/#person/'+me)
 await b.getByText('Test Nest Two').waitFor();await b.waitForTimeout(3000);await shot(b,kind+'-seen')
 assert.equal((await state(b)).people.find(p=>p.id===pip).homes,undefined)
 await btn(b,'Take me off this list').click();await btn(b,'Put me back').waitFor()
 const c=await open(3),seen=async()=>(await state(c)).people.find(p=>p.id===me)
 assert.deepEqual((await seen()).homes[1].with,[{name:'Tiny <b>T</b>'}])
 await btn(b,'Put me back').click();await btn(b,'Take me off this list').waitFor()
 await btn(a,'Edit homes').click();await panel.getByLabel('Hide my homes and housemates').check()
 await btn(a,'Save changes').click();await panel.waitFor({state:'hidden'});await a.getByText('Hidden. Only you can see this.').waitFor()
 assert.equal((await seen()).homes,undefined)
 for(const p of [a,b])assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll')
 assert.deepEqual(errors,[])
})
