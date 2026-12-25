import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {chromium} from './Shared Town/node_modules/playwright/index.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin='https://trial.invalid',mail=[];let slow=0
const book=groupBook(origin,async(...m)=>{await new Promise(r=>setTimeout(r,slow));mail.push(m)}),town=createTown({origin,invites:book.invites,guestMail:book})
town.listen(0,'127.0.0.1');await once(town,'listening')
const url='http://127.0.0.1:'+town.address().port,invite=book.link.split('/').pop(),pause=n=>new Promise(r=>setTimeout(r,n))
const api=async b=>{const t=performance.now(),r=await fetch(url+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(b)});return{status:r.status,text:await r.text(),cookie:r.headers.get('set-cookie'),ms:performance.now()-t}}
const code=()=>mail.at(-1)[2].match(/\d{6}/)[0]
await api({op:'mailCode',invite,email:'raven@example.invalid'})
const first=JSON.parse((await api({op:'join',invite,email:'raven@example.invalid',code:code()})).text);assert(first.me)
// Known and unknown addresses look the same, in words and in speed.
slow=700;const n=mail.length,ticket=r=>JSON.parse(r.text).ticket,plain=r=>[r.status,r.text.replace(/[a-f0-9]{32}/,'T')]
const known=await api({op:'mailCode',email:'raven@example.invalid'}),strange=await api({op:'mailCode',email:'nobody@example.invalid'})
assert.equal(known.status,200);assert.deepEqual(plain(known),plain(strange));assert(known.ms<400&&strange.ms<400,'a reply waited for the email')
await pause(900);assert.equal(mail.length,n+1);assert.equal(mail.at(-1)[0],'raven@example.invalid');slow=0
const good=code(),wrong=good==='000000'?'111111':'000000'
const w1=await api({op:'join',email:'raven@example.invalid',code:wrong,ticket:ticket(known)}),w2=await api({op:'join',email:'nobody@example.invalid',code:wrong,ticket:ticket(strange)})
assert.deepEqual([w1.status,w1.text,w1.cookie],[w2.status,w2.text,w2.cookie]);assert.equal(w1.status,403)
// A stranger without the ticket can't use up the code, or use it.
for(let i=0;i<8;i++)await api({op:'join',email:'raven@example.invalid',code:wrong,ticket:'0'.repeat(32)})
for(const t of [undefined,'',null,{},'0'.repeat(32)])assert.equal((await api({op:'join',email:'raven@example.invalid',code:good,ticket:t})).status,403)
assert.equal(JSON.parse((await api({op:'join',email:'raven@example.invalid',code:good,ticket:ticket(known)})).text).me,first.me)
assert.equal((await api({op:'join',email:'raven@example.invalid',code:good,ticket:ticket(known)})).status,403,'a code works once')
// Requests without the link don't cancel a code sent through the link.
await api({op:'mailCode',invite,email:'raven@example.invalid'});const linked=code()
const again=await api({op:'mailCode',email:'raven@example.invalid'});await pause(50);const last=code()
for(let i=0;i<6;i++)await api({op:'join',email:'raven@example.invalid',code:last==='000000'?'111111':'000000',ticket:ticket(again)})
assert.equal((await api({op:'join',email:'raven@example.invalid',code:last,ticket:ticket(again)})).status,403,'five wrong guesses must use up a code')
assert.equal((await api({op:'join',invite,email:'raven@example.invalid',code:linked})).status,200)
// A code sent through the group link can't create an account without the link.
await api({op:'mailCode',invite,email:'new@example.invalid'});const fresh=code()
for(const x of [{},{ticket:''},{ticket:'0'.repeat(32)},{invite:'wrong'},{invite:'',ticket:''}])assert.equal((await api({op:'join',email:'new@example.invalid',code:fresh,...x})).status,403)
assert.equal((await api({op:'mailCode',invite:'',email:'raven@example.invalid'})).status,403)
// Limits are the same for both, and made-up addresses can't lock members out.
for(const e of ['raven@example.invalid','nobody@example.invalid'])for(let i=0;i<4;i++)await api({op:'mailCode',email:e})
const l1=await api({op:'mailCode',email:'raven@example.invalid'}),l2=await api({op:'mailCode',email:'nobody@example.invalid'})
assert.deepEqual([l1.status,l1.text],[l2.status,l2.text]);assert.equal(l1.status,429)
await api({op:'mailCode',invite,email:'wren@example.invalid'});await api({op:'join',invite,email:'wren@example.invalid',code:code()})
for(let i=0;i<150;i++)await api({op:'mailCode',email:'fake'+i+'@example.invalid'})
const before=mail.length;assert.equal((await api({op:'mailCode',email:'wren@example.invalid'})).status,200);await pause(50);assert.equal(mail.length,before+1)
town.close()
// On a phone, with a fresh town.
const book2=groupBook(origin,async(...m)=>{mail.push(m)}),t2=createTown({origin,invites:book2.invites,guestMail:book2});t2.listen(0,'127.0.0.1');await once(t2,'listening')
const u2='http://127.0.0.1:'+t2.address().port,inv2=book2.link.split('/').pop(),say=b=>fetch(u2+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json())
await say({op:'mailCode',invite:inv2,email:'raven@example.invalid'});const me=(await say({op:'join',invite:inv2,email:'raven@example.invalid',code:code()})).me;assert(me)
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']}),shots=process.argv[2]
try{for(const [name,view] of [['phone',{viewport:{width:393,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2}],['desktop',{viewport:{width:1280,height:800}}]]){
 const p=await(await b.newContext(view)).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
 await p.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort();const r=await fetch(u2+u.pathname+u.search,{method:q.method(),headers:{origin,cookie:(await q.allHeaders()).cookie||'','content-type':'application/json'},body:q.postDataBuffer()||undefined}),h=Object.fromEntries(r.headers);for(const k of ['connection','keep-alive','transfer-encoding'])delete h[k];await route.fulfill({status:r.status,headers:h,body:Buffer.from(await r.arrayBuffer())})})
 const shot=async s=>shots&&p.screenshot({path:shots+'/'+name+'-'+s+'.png'})
 await p.goto(origin+'/');await p.getByRole('heading',{name:'Welcome back'}).waitFor();await p.waitForTimeout(900);await shot('1-email')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
 await p.getByLabel('Your email').fill('raven@example.invalid');await p.getByRole('button',{name:'Email me a code'}).click()
 await p.getByLabel('Email code').waitFor();await p.waitForTimeout(300);await shot('2-code')
 await p.getByLabel('Email code').fill(code())
 await p.getByLabel('Email code').waitFor({state:'detached'})
 assert.equal(await p.evaluate(async()=>(await(await fetch('/api')).json()).me),me,'the same account must open')
 await p.waitForTimeout(1500);await shot('3-in');assert.deepEqual(errors,[])
}
}finally{await b.close();t2.close()}
console.log('PASS: returning members sign in without the link, strangers learn nothing, new people still need the link');process.exit()
