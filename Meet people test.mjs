// "People to meet" in the real group setup, mostly people who haven't joined yet. Made-up people only.
import {scenery} from './Group scenery.mjs'
import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {chromium} from './Shared Town/node_modules/playwright/index.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin='https://trial.invalid',queue=[],guestMail=groupBook(origin,async(...a)=>queue.push(a))
const r=(name,friendly,more={})=>({id:'id-'+name,sourceKey:'SECRET-'+name,name,tags:[],style:{look:name.length%20},friendly,matchmaking:'SECRET',closeness:'SECRET',summary:'SECRET',...more})
const cast=[r('Wren Hollow',{tags:['Poetry','Tango'],work:['Woodworker'],offers:['Woodworking'],communities:['Hollyhock University']}),r('Ash Vale',{tags:['Film'],offers:['Filmmaking'],know:'Tango partner'}),r('Ivy Bell',{tags:['Tango','Yoga'],offers:['Dance teaching']}),r('Little Bean',{tags:['Tango','Poetry']},{claim:false}),...Array.from({length:160},(_,i)=>r('Neighbour '+i,{tags:[['Music','Games','Art','Travel'][i%4]]}))]
guestMail.scenery=scenery(guestMail,cast)
const server=createTown({origin,invites:guestMail.invites,guestMail});server.listen(0,'127.0.0.1');await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),errors=[]
const call=async(body,cookie='',locals)=>{const res=await fetch(url+'/api',{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json',...(locals?{'x-locals':locals}:{})},body:body&&JSON.stringify(body)});return {v:await res.json(),status:res.status,cookie:res.headers.get('set-cookie')?.split(';')[0]}}
async function join(email,profile){
 const invite=guestMail.link.split('/').pop();await call({op:'mailCode',email,invite})
 const {cookie}=await call({op:'join',email,invite,code:queue.at(-1)[2].match(/\d{6}/)[0]});const out=await call({op:'profile',profile},cookie);assert.equal(out.status,200);return cookie
}
try{
 const mine={name:'Sky Rivers',tags:['Tango','Poetry'],dream:'Make a short film about my street.',bio:'I met half my friends through Hollyhock University.',seeking:['Love','Friends'],adult:true}
 const me=await join('sky@example.invalid',mine)
 await join('fern@example.invalid',{name:'Fern Oak',tags:['Tango'],seeking:['Friends'],dream:'Fill a barn with dancing.'})
 // Someone who has signed in but not finished joining gets no suggestions.
 const invite=guestMail.link.split('/').pop();await call({op:'mailCode',email:'half@example.invalid',invite})
 const half=await call({op:'join',email:'half@example.invalid',invite,code:queue.at(-1)[2].match(/\d{6}/)[0]});assert(!half.v.meet&&!(await call(null,half.cookie)).v.meet&&!(await call(null)).v.meet)
 const one=(await call(null,me)).v,name=id=>[...one.people,...one.locals].find(p=>p.id===id).name,list=one.meet.people.map(x=>({name:name(x.id),why:x.why}))
 console.log(JSON.stringify(list,null,1))
 assert(!JSON.stringify(one).includes('SECRET')&&!list.some(x=>x.name==='Little Bean'))
 assert(['Wren Hollow','Fern Oak','Ash Vale','Ivy Bell'].every(n=>list.some(x=>x.name===n)))
 assert(list.length<=9)
 assert(!/love/i.test(JSON.stringify(list))&&!list.find(x=>x.name==='Ash Vale').why.some(w=>/tango/i.test(w)))
 // A page that skips resending neighbours still gets its suggestions.
 const t=performance.now();for(let i=0;i<20;i++)assert.deepEqual((await call(null,me,one.localsRev)).v.meet,one.meet);console.log('ms a visit',(performance.now()-t)/20)
 for(const mobile of [true,false]){
  const c=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:820},deviceScaleFactor:2}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
  await p.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort();const x=await fetch(url+u.pathname,{method:q.method(),headers:{origin,cookie:me,'content-type':'application/json','x-locals':q.headers()['x-locals']||''},body:q.postDataBuffer()||undefined}),h=Object.fromEntries(x.headers);for(const k of ['connection','keep-alive','transfer-encoding'])delete h[k];await route.fulfill({status:x.status,headers:h,body:Buffer.from(await x.arrayBuffer())})})
  await p.goto(origin+'/#town');await p.waitForFunction(()=>document.querySelector('#live').contentWindow?.gameReady,null,{timeout:20000}).catch(()=>{})
  await p.goto(origin+'/#contacts');const box=p.locator('#screen .meetPeople');await box.getByRole('button',{name:'Find on map'}).first().waitFor();assert.doesNotMatch(await box.innerText(),/joined/);await p.waitForTimeout(1500)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=(mobile?390:1366))
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/group-'+(mobile?'phone':'computer')+'.png'})
  const shown=async()=>(await box.locator('.meetCard b').allTextContents()).join(),was=await shown();await box.getByRole('button',{name:'Show others'}).click();assert.notEqual(await shown(),was);await p.reload();await box.locator('.meetCard').first().waitFor()
  if(mobile){
   const who=await box.locator('.meetCard').filter({hasText:'Find on map'}).first().locator('b').textContent()
   await box.getByRole('button',{name:'Hide '+who}).tap();await box.getByText(who+' is hidden.').waitFor()
   assert(!(await call(null,me)).v.meet.people.some(x=>name(x.id)===who));await box.getByRole('button',{name:'Undo'}).tap();await box.locator('.meetCard b').filter({hasText:who}).waitFor()
   await box.locator('.meetCard').filter({hasText:'Find on map'}).first().locator('.meetWho').tap();await p.locator('#screen h1').filter({hasText:/Wren|Ash|Ivy/}).waitFor()
  }
  await c.close()
 }
 assert.deepEqual(errors,[]);console.log('People to meet: group setup passes.')
}finally{await browser.close();server.close()}
