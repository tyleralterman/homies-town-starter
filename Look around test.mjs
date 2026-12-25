// What a stranger gets from Look around: names, photos, avatars, houses and the
// map. Nothing else. Made-up people only.
import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {scenery} from './Group scenery.mjs'
import {pictures} from './Homie pictures.mjs'
import {lookAround,network} from './Shared Town/look.mjs'
import {style} from './Shared Town/town.mjs'
import {publicPlaces} from './Shared Town/places/index.mjs'
import {chromium} from './Shared Town/node_modules/playwright/index.mjs'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const sharp=createRequire(new URL('./Shared Town/package.json',import.meta.url))('sharp')
const dir=mkdtempSync(tmpdir()+'/look-');let n=0
for(const k of ['avatar','photo','home']){mkdirSync(dir+'/'+k);for(const key of ['p901','p902','p903'])await sharp({create:{width:300,height:300,channels:3,background:{r:40*++n,g:120,b:200-n*20}}}).webp().toFile(dir+'/'+k+'/'+key+'.webp')}
const origin='https://trial.invalid',mail=[],book=groupBook(origin,async(...m)=>{mail.push(m)})
const facts={tags:['Music'],work:['Educator'],offers:['Teaching'],communities:['Hollyhock'],places:['Brooklyn'],from:['Portugal'],qualities:['Kind'],spirit:['Meditation'],nature:'SECRET NATURE',noRomance:true,behaviors:['SECRET WAY'],bio:'RESIDENT BIO',know:'RESIDENT KNOW',web:[{url:'https://resident.example.com/'}]}
const shown=k=>pictures([{sourceKey:k}],dir).of({sourceKey:k})
book.scenery=scenery(book,[{id:'secret-c',sourceKey:'p903',name:'Little Pip',claim:false,openPhoto:shown('p903').photo,style:style({}),friendly:facts},{id:'secret-a',openPhoto:shown('p901').photo,sourceKey:'p901',nature:{way:'SECRET NATURE'},noRomance:true,behaviors:['SECRET WAY'],original:{look:3,features:{skin:'#aa7755',locks:'#221100',beard:true,held:'SECRET NATURE',themes:['SECRET WAY']},blueprint:{shape:'round',detail:'pool',roof:'#112233',wall:'#445566',district:'SECRET WAY'},design:{color:'#112233',motif:'moon'}},name:'Robin Vale',house:'RESIDENT HOUSE',style:style({}),friendly:facts},{id:'secret-b',sourceKey:'p902',name:'Ash Moor',style:style({look:4}),friendly:facts}],dir)
// Closed is the normal state: a signed-out visitor gets nothing.
{const shut=createTown({origin,invites:book.invites,guestMail:book});shut.listen(0,'127.0.0.1');await once(shut,'listening')
 const at='http://127.0.0.1:'+shut.address().port,r=await fetch(at+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op:'look'})})
 assert.equal(r.status,401);assert.doesNotMatch(await r.text(),/people|places/);assert.equal(r.headers.get('set-cookie'),null);assert.equal((await(await fetch(at+'/api')).json()).lookOpen,undefined);shut.close()}
const town=createTown({origin,invites:book.invites,guestMail:book,lookOpen:true});town.listen(0,'127.0.0.1');await once(town,'listening')
const url='http://127.0.0.1:'+town.address().port,invite=book.link.split('/').pop()
const say=async(b,cookie='',path='/api',ip='192.0.2.1')=>{const r=await fetch(url+path,{method:b?'POST':'GET',headers:{origin,cookie,'cf-connecting-ip':ip,'content-type':'application/json'},body:b&&JSON.stringify(b)}),text=await r.text();return{status:r.status,text,robots:r.headers.get('x-robots-tag'),cookie:r.headers.get('set-cookie')?.split(';')[0],v:text[0]==='{'?JSON.parse(text):null}}
const code=()=>mail.at(-1)[2].match(/\d{6}/)[0],enter=async e=>{await say({op:'mailCode',invite,email:e});return say({op:'join',invite,email:e,code:code()})}
const jpeg='data:image/jpeg;base64,'+(await sharp({create:{width:20,height:20,channels:3,background:'#c55'}}).jpeg().toBuffer()).toString('base64')
const join=async(name,lookAround)=>{const c=(await enter(name.toLowerCase()+'@example.invalid')).cookie,r=await say({op:'profile',photo:jpeg,profile:{name,tags:['Jazz'],bio:'MEMBER BIO',status:'MEMBER STATUS',dream:'MEMBER DREAM',news:'MEMBER NEWS',house:'MEMBER HOUSE',links:[],style:{}}},c);assert.equal(r.status,200);assert.equal(r.v.lookAround,null);const v=lookAround===undefined?r.v:(await say({op:'lookAround',on:lookAround},c)).v;return{c,id:r.v.me,v}}
const wren=await join('Wren',true),lark=await join('Lark',false),finch=await join('Finch')
assert.equal(wren.v.lookAround,true);assert.equal(lark.v.lookAround,false);assert.equal(finch.v.lookAround,null)
// The list holds exactly the agreed fields.
const seen=await say({op:'look'});assert.equal(seen.status,200);assert.deepEqual(Object.keys(seen.v).sort(),['people','places']);assert.deepEqual(seen.v.places,publicPlaces)
assert.deepEqual(seen.v.people.map(p=>p.name).sort(),['Ash Moor','Robin Vale','Wren'])
for(const p of seen.v.people){for(const k of Object.keys(p))assert(['id','name','style','plot','photo','figure','homePic','tags','local','original'].includes(k),k);assert.deepEqual(p.tags,[]);assert.match(p.id,/^local-/);assert.deepEqual(p.style,style(p.style))}
assert.doesNotMatch(seen.text,/SECRET|nature|noRomance|behaviors|moon|MEMBER|RESIDENT|Jazz|"Music"|Educator|Teaching|"Hollyhock"|Brooklyn|Portugal|"Kind"|Meditation|secret-|p90[123]|Little|example\.|Lark|Finch/)
for(const m of [wren,lark,finch])assert(!seen.text.includes(m.id))
// Pictures need the pass that came with the list.
const bird=seen.v.people.find(p=>p.name==='Wren'),robin=seen.v.people.find(p=>p.name==='Robin Vale'),pics=[bird.photo,robin.photo,robin.figure,robin.homePic]
for(const p of pics){assert.equal((await say(null,seen.cookie,p)).status,200);for(const c of ['','look=1','look='+(Date.now()+9e6)+'.'+'0'.repeat(64),'look='+'9'.repeat(13)+'.'+seen.cookie.split('.')[1]])assert.equal((await say(null,c,p)).status,404)}
// A child never appears, and a photo nobody checked stays in, with its avatar shown instead.
const ash=seen.v.people.find(p=>p.name==='Ash Moor');assert.equal(ash.photo,'');assert(ash.figure)
for(const p of [shown('p902').photo,...Object.values(shown('p903'))])assert.equal((await say(null,seen.cookie,p)).status,404)
// The pass opens nothing else, and plain requests still get nothing.
assert.equal((await say(null,seen.cookie,'/photo/'+wren.id)).status,404)
for(const c of ['',seen.cookie]){const r=await say(null,c);assert.deepEqual(Object.keys(r.v).sort(),['demo','emailPilot','groupPilot','lookOpen','pilot'])}
for(const op of ['characterSearch','characterPreview','earlier','giftShelf','talk','lookAround'])assert.equal((await say({op,query:'a',choice:'secret-a',to:wren.id,on:true},seen.cookie)).status,401)
// Members change their mind, and a hidden one disappears at once with their photo.
assert.equal((await say({op:'lookAround',on:false},wren.c)).v.lookAround,false);assert.equal((await say(null,seen.cookie,bird.photo)).status,404)
assert.doesNotMatch((await say({op:'look'})).text,/Wren/);await say({op:'lookAround',on:true},wren.c);assert.match((await say({op:'look'})).text,/Wren/)
// Joining as yourself without claiming your character, and not saying yes, hides that character too.
const ro=await join('Robin',false),gone=await say({op:'look'});assert.doesNotMatch(gone.text,/Robin/);assert.equal((await say(null,seen.cookie,robin.photo)).status,404)
await say({op:'lookAround',on:true},ro.c);assert.match((await say({op:'look'})).text,/Robin Vale/)
// Someone the owner has taken out of town stays out of sight, and so does their character.
{const v=lookAround(),there=out=>({members:[{id:'x1',phone:'x1',plot:3,lookAround:true,photo:jpeg,...(out===undefined?{}:{out}),profile:{name:'Ash',style:style({})}}]}),
 names=o=>v.view(there(o),book.scenery).people.map(p=>p.name),mine=v.view(there(),book.scenery).people.find(p=>p.name==='Ash').photo
 assert(names(false).includes('Ash'));for(const o of [true,1,'2026-12-23'])assert.deepEqual(names(o),['Robin Vale']);assert(v.photo(there(),mine));assert.equal(v.photo(there(true),mine),null)}
// A member the owner hid in the original town disappears for visitors and for other members, photo too, and still sees the town.
{const real=book.scenery,photo=(await say({op:'look'})).v.people.find(p=>p.name==='Wren').photo;assert.equal((await say(null,seen.cookie,photo)).status,200);assert.equal((await say(null,lark.c,'/photo/'+wren.id)).status,200)
 book.scenery=Object.assign((...a)=>real(...a),real,{records:[...real.records,{gone:true,out:true,off:true}],holder:(s,r)=>r.out?s.members.find(m=>m.profile.name==='Wren').phone:real.holder(s,r)})
 assert.doesNotMatch((await say({op:'look'})).text,/Wren/);assert.equal((await say(null,seen.cookie,photo)).status,404);assert.equal((await say(null,lark.c,'/photo/'+wren.id)).status,404)
 assert(!(await say(null,lark.c)).v.people.some(p=>p.name==='Wren'));assert((await say(null,wren.c)).v.people.some(p=>p.name==='Wren'))
 book.scenery=real;assert.match((await say({op:'look'})).text,/Wren/)}
// Search engines and bulk copying.
for(const p of ['/','/api','/robots.txt',robin.photo])assert.match((await say(null,seen.cookie,p)).robots,/noindex.*noarchive.*noimageindex/)
assert.match((await say(null,'','/robots.txt')).text,/Disallow: \/look\//);assert.match((await say(null,'','/')).text,/name="robots" content="noindex/)
let last;for(let i=0;i<41;i++)last=await say({op:'look'},'','/api','198.51.100.7');assert.equal(last.status,429);assert.equal((await say({op:'look'},'','/api','198.51.100.8')).status,200)
let six;for(let i=0;i<41;i++)six=await say({op:'look'},'','/api','2001:db8:1:2::'+i);assert.equal(six.status,429)
for(let i=0;i<701;i++)last=await say(null,seen.cookie,robin.photo,'198.51.100.9');assert.equal(last.status,429)
for(let i=0;i<13;i++)last=await say({op:'look'},'','/api','');assert.equal(last.status,429)
for(const [a,b] of [['2001:db8::1','2001:0db8:0:0:9::5'],['2001:DB8:1:2::9','2001:db8:1:2:3:4:5:6'],['::ffff:192.0.2.1','192.0.2.1']])assert.equal(network(a),network(b));assert.notEqual(network('2001:db8:1:2::1'),network('2001:db8:1:3::1'));assert.equal(network(undefined),'')
const visits=lookAround(),old=visits.pass(Date.now()-7201000),live=visits.pass();assert(!visits.holds('look='+old.value));assert(visits.holds('a=b; look='+live.value));assert(!visits.holds('look='+(Date.now()+9e6)+'.'+live.value.split('.')[1]));assert(!lookAround().holds('look='+live.value))
// On a phone and a computer, and from there into the town.
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']}),shots=process.argv[2]
try{for(const [name,view] of [['phone',{viewport:{width:393,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2}],['desktop',{viewport:{width:1280,height:800}}]]){
 const p=await(await b.newContext(view)).newPage(),errors=[],asked=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
 await p.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort();if(q.method()==='POST')asked.push(q.postDataJSON().op);const r=await fetch(url+u.pathname,{method:q.method(),headers:{origin,'cf-connecting-ip':'203.0.113.'+view.viewport.width%200,cookie:(await q.allHeaders()).cookie||'','content-type':'application/json'},body:q.postDataBuffer()||undefined}),h=Object.fromEntries(r.headers);for(const k of ['connection','keep-alive','transfer-encoding'])delete h[k];await route.fulfill({status:r.status,headers:h,body:Buffer.from(await r.arrayBuffer())})})
 const shot=async s=>{await p.waitForTimeout(900);if(shots)await p.screenshot({path:shots+'/'+name+'-'+s+'.png'})}
 await p.goto(origin+'/');await p.getByRole('button',{name:'Look around'}).waitFor();await shot('1-sign-in');await p.getByRole('button',{name:'Look around'}).click()
 await p.getByText('You’re just looking').waitFor();const map=()=>p.frames().find(f=>f.url().endsWith('/map.html'))
 await p.waitForFunction(()=>document.getElementById('live').contentWindow?.gameReady&&document.getElementById('live').contentDocument.getElementById('lookStyle'));await p.waitForTimeout(3500);await shot('2-town')
 const ids=await p.evaluate(()=>looking.people.map(q=>[q.name,q.id]));assert.equal(ids.length,4)
 await p.getByRole('button',{name:'Find people'}).click();await p.getByLabel('Find a friend').fill('vale');assert.equal(await p.locator('.lookList button:visible').count(),1);await shot('9-find');await p.getByRole('button',{name:'Robin Vale'}).click();await p.getByRole('heading',{name:'Robin Vale'}).waitFor();await p.keyboard.press('Escape')
 for(const who of ['Robin Vale','Wren']){const id=ids.find(x=>x[0]===who)[1];await map().evaluate(id=>window.onViewProfile(id),id);await p.getByRole('heading',{name:who}).waitFor();await p.getByText('Sign in to see more').first().waitFor();await shot(who==='Wren'?'4-member':'3-person');if(who==='Wren')await p.keyboard.press('Escape');else await p.getByRole('button',{name:'Find on map'}).click();await p.waitForTimeout(900)}
 await shot('5-follow');assert.doesNotMatch(await map().evaluate(()=>document.body.innerText),/Hasn’t joined yet/)
 await map().evaluate(()=>window.mapTool('mapSearch'));await p.getByRole('heading',{name:'Sign in to see more'}).waitFor()
 await p.locator('dialog').getByRole('button',{name:'Keep looking'}).click();await p.evaluate(()=>{for(const q of looking.people)for(const k of ['photo','figure','homePic'])if(q[k])q[k]='/pic/'+'0'.repeat(24)+'.webp'})
 await map().evaluate(id=>window.onViewProfile(id),ids[0][1]);await p.waitForTimeout(700);assert(await p.evaluate(()=>{const a=[...document.querySelectorAll('.lookPerson img')];return a.length>=2&&a.every(i=>i.complete&&i.naturalWidth>0)}));await shot('8-fallback')
 assert.deepEqual(asked,['look']);await p.locator('dialog').getByRole('button',{name:'Sign in',exact:true}).click();await p.getByLabel('Your email').waitFor()
 await p.getByLabel('Your email').fill('finch@example.invalid');await p.getByRole('button',{name:'Email me a code'}).click();await p.getByLabel('Email code').fill(await p.waitForTimeout(200).then(code))
 await p.getByText('Inbox').first().waitFor();await p.waitForFunction(()=>document.getElementById('live').contentWindow?.gameReady);await p.waitForTimeout(2500);assert.equal(await map().locator('#lookStyle').count(),0);assert(await map().locator('#mapTools').isVisible());await shot('7-in')
 assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
}
}finally{await b.close();town.close();rmSync(dir,{recursive:true})}
console.log('PASS: visitors see names, pictures and the map, nothing else, and only while it is switched on');process.exit()
