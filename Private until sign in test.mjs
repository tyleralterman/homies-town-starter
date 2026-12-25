// Nothing about anyone before sign-in. Names, photos and avatars until someone
// finishes joining. Everything approved after that. Made-up people only.
import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {scenery} from './Group scenery.mjs'
import {style} from './Shared Town/town.mjs'
import {chromium} from './Shared Town/node_modules/playwright/index.mjs'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const sharp=createRequire(new URL('./Shared Town/package.json',import.meta.url))('sharp')
const dir=mkdtempSync(tmpdir()+'/faces-')
let n=0;for(const k of ['avatar','photo','home']){mkdirSync(dir+'/'+k);for(const key of ['p901','p902'])await sharp({create:{width:300,height:300,channels:3,background:{r:40*++n,g:120,b:200-n*20}}}).webp().toFile(dir+'/'+k+'/'+key+'.webp')}
const origin='https://trial.invalid',mail=[],book=groupBook(origin,async(...m)=>{mail.push(m)})
const facts={tags:['Music'],work:['Educator'],offers:['Teaching'],communities:['Hollyhock'],places:['Brooklyn'],qualities:['Kind'],bio:'RESIDENT BIO',nature:'SECRET NATURE',noRomance:true,behaviors:['SECRET WAY']}
book.scenery=scenery(book,[{id:'a',sourceKey:'p901',name:'Robin Vale',nature:{way:'SECRET NATURE'},noRomance:true,behaviors:['SECRET WAY'],style:style({}),friendly:facts},{id:'b',sourceKey:'p902',name:'Robin Vale',style:style({}),friendly:{...facts,work:['Producer']}}],dir)
const town=createTown({origin,invites:book.invites,guestMail:book});town.listen(0,'127.0.0.1');await once(town,'listening')
const url='http://127.0.0.1:'+town.address().port,invite=book.link.split('/').pop()
const say=async(b,cookie='',path='/api')=>{const r=await fetch(url+path,{method:b?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},body:b&&JSON.stringify(b)}),text=await r.text();return{status:r.status,text,cookie:r.headers.get('set-cookie')?.split(';')[0]}}
const code=()=>mail.at(-1)[2].match(/\d{6}/)[0],enter=async e=>{await say({op:'mailCode',invite,email:e});return say({op:'join',invite,email:e,code:code()})}
const wren=(await enter('wren@example.invalid')).cookie,jpeg='data:image/jpeg;base64,'+(await sharp({create:{width:20,height:20,channels:3,background:'#c55'}}).jpeg().toBuffer()).toString('base64')
const saved=await say({op:'profile',photo:jpeg,profile:{name:'Wren Test',tags:['Jazz'],bio:'MEMBER BIO',style:{}}},wren);assert.equal(saved.status,200)
const secrets=/SECRET|"(?:nature|noRomance|behaviors)"|MEMBER BIO|RESIDENT BIO|Jazz|Educator|Producer|Teaching|Brooklyn|"Hollyhock"|"Kind"|p90[12]|example\.invalid/
const me=JSON.parse(saved.text),resident=me.locals[0],photo='/photo/'+me.me
assert.match(saved.text,/MEMBER BIO/);assert.equal(me.locals.length,2);assert.match(saved.text,/RESIDENT BIO/)
// Signed out, with or without the link: nobody at all.
const out=await say();assert.doesNotMatch(out.text,/Wren|Robin/);assert(!JSON.parse(out.text).people)
for(const p of [photo,resident.photo,resident.figure,resident.homePic])assert.equal((await say(null,'',p)).status,404)
for(const b of [{op:'characterSearch',query:'robin'},{op:'characterPreview',choice:'a'},{op:'earlier'},{op:'giftShelf'},{op:'talk',to:me.me}])for(const x of [{},{invite}]){const r=await say({...b,...x});assert.equal(r.status,401);assert.doesNotMatch(r.text,/Robin|Wren/)}
// Signed in but not finished joining: names, photos and avatars.
const joined=await enter('new@example.invalid'),half=joined.cookie
for(const r of [joined,await say(null,half),await say({op:'characterSearch',query:'robin'},half),await say({op:'characterPreview',choice:'a'},half)])assert.doesNotMatch(r.text,secrets)
const seen=JSON.parse(joined.text).people.find(p=>p.id===me.me);assert.deepEqual(Object.keys(seen).sort(),['id','name','photo','plot','style','tags']);assert.equal(seen.name,'Wren Test')
assert.deepEqual(JSON.parse(joined.text).locals,[])
const found=JSON.parse((await say({op:'characterSearch',query:'robin'},half)).text);assert.equal(found.length,2);assert.notEqual(found[0].photo,found[1].photo)
for(const [p,s] of [[photo,200],[resident.photo,200],[resident.figure,200],[resident.homePic,404]])assert.equal((await say(null,half,p)).status,s)
for(const b of [{op:'talk',to:me.me},{op:'meet',to:me.me},{op:'intro',a:me.me,b:me.me}]){const r=await say(b,half);assert(r.status>=400);assert.doesNotMatch(r.text,secrets)}
// On a phone, and then everything once joined.
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']}),shots=process.argv[2]
try{
 const p=await(await b.newContext({viewport:{width:393,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
 await p.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort();const r=await fetch(url+u.pathname,{method:q.method(),headers:{origin,cookie:(await q.allHeaders()).cookie||'','content-type':'application/json'},body:q.postDataBuffer()||undefined}),h=Object.fromEntries(r.headers);for(const k of ['connection','keep-alive','transfer-encoding'])delete h[k];await route.fulfill({status:r.status,headers:h,body:Buffer.from(await r.arrayBuffer())})})
 const shot=async s=>{await p.waitForTimeout(700);if(shots)await p.screenshot({path:shots+'/'+s+'.png'})}
 await p.goto(origin+'/');await p.getByRole('heading',{name:'Welcome back'}).waitFor();await shot('p1')
 await p.goto('about:blank');await p.goto(book.link);await p.getByRole('heading',{name:'Join fellow homies'}).waitFor();await shot('p2')
 await p.getByLabel('Your email').fill('phone@example.invalid');await p.getByRole('button',{name:'Email me a code'}).click();await p.getByLabel('Email code').fill(code())
 await p.getByLabel('Search your name').fill('robin');await p.locator('.claimPick').nth(1).waitFor();await p.getByText('Finish joining to see more').waitFor()
 assert(await p.locator('.claimPick img').evaluateAll(l=>l.length===2&&l.every(i=>i.complete&&i.naturalWidth)));await shot('p3')
 await p.locator('.claimPick').first().click();await p.getByText('Is this you?').waitFor();await p.waitForTimeout(1500);assert.equal(await p.locator('.studioTrouble').count(),0,'the avatar preview must draw');await shot('p4');assert.deepEqual(errors,[])
}finally{await b.close();town.close();rmSync(dir,{recursive:true})}
console.log('PASS: nothing before sign-in, names and faces while joining, full profiles once joined');process.exit()
