// Someone else's town: their name and friends show up, stay private, and survive a restart.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,statSync,readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {friends,town,firstRun,keyOf} from './My town.mjs'
import {preview,live,mailer} from './Open my town.mjs'
const sharp=createRequire(new URL('./Shared Town/package.json',import.meta.url))('sharp')
const dir=mkdtempSync(join(tmpdir(),'my-town-test-')),put=(f,v)=>writeFileSync(join(dir,f),JSON.stringify(v))
// The first run makes both files, and never replaces them.
assert.deepEqual(firstRun(dir),['town','friends']);assert.equal(friends(dir).length,3);assert.deepEqual(firstRun(dir),[])
put('town.json',{name:'Pebble Bay',host:'Odd',address:'https://pebble.example.org/'})
const list=[{name:'Quilla Fern',interests:['Lute repair','Tea'],communities:['Moth Club'],offers:['Lute lessons'],bio:'Fixes lutes.',photo:'q.png'},{name:'Osric Bell',email:'Osric@example.invalid',interests:['Tea']},{name:'Tiny Bell',child:true}]
put('friends.json',list);mkdirSync(join(dir,'photos'))
await sharp({create:{width:900,height:600,channels:3,background:'#246'}}).png().toFile(join(dir,'photos','q.png'))
// Mistakes are explained in plain words.
const wrong=(v,say)=>{put('friends.json',v);assert.throws(()=>friends(dir),say)}
wrong([],/at least one friend/);wrong([{}],/needs a name/);wrong([{name:'A'},{name:'a'}],/Two friends are called/)
wrong([{name:'A',interests:'Tea'}],/must be a list/);wrong([{name:'A',house:{shape:'igloo'}}],/house shape can be cottage/);wrong([{name:'A',photo:'../town.json'}],/no picture/)
writeFileSync(join(dir,'friends.json'),'[{');assert.throws(()=>friends(dir),/has a typo/)
put('friends.json',list)
assert.throws(()=>town(mkdtempSync(join(tmpdir(),'empty-'))),/is missing/)
assert.equal(town(dir).address,'https://pebble.example.org');assert.equal(town(dir).lookAround,false)
put('town.json',{name:'Pebble Bay'});assert.equal(town(dir,{FLY_APP_NAME:'pebble-bay'}).address,'https://pebble-bay.fly.dev')
put('town.json',{name:'Pebble Bay',host:'Odd',address:'https://pebble.example.org'})
// Moving or adding friends never changes who anyone is.
put('friends.json',[{name:'New Person'},...list]);assert.equal(friends(dir)[1].sourceKey,keyOf('quilla fern'));put('friends.json',list)
assert.equal(mailer(town(dir),{}),null);assert.throws(()=>mailer(town(dir),{GMAIL_USER:'a@example.invalid',GMAIL_APP_PASSWORD:'my normal one'}),/app password/)

function visitor(base,origin=base,extra={}){
 let cookie=''
 return async body=>{
  const r=await fetch(base+'/api',body?{method:'POST',headers:{origin,cookie,'content-type':'application/json',...extra},body:JSON.stringify(body)}:{headers:{cookie,...extra}})
  const set=r.headers.get('set-cookie');if(set)cookie=set.split(';')[0]
  return {status:r.status,...await r.json()}
 }
}
const codeIn=m=>String(m).match(/\b\d{6}\b/)[0]
async function join_(call,invite,email,code){assert((await call({op:'mailCode',invite,email})).ok);return call({op:'join',invite,email,code:code()})}

{ // On this computer.
 const said=[],p=await preview({port:0,dir,say:m=>said.push(m)}),url=new URL(p.link),base=url.origin,invite=url.hash.split('/').pop()
 const page=await (await fetch(base+'/')).text();assert.match(page,/<title>Pebble Bay<\/title>/);assert.doesNotMatch(page,/Homies Town|homies\.town/)
 for(const f of ['/app.js','/map.js','/manifest.webmanifest']){const r=await fetch(base+f);assert.equal(r.status,200,'run npm run build first');assert.doesNotMatch(await r.text(),/Homies Town/)}
 assert.match(await (await fetch(base+'/app.js')).text(),/How Odd knows/)
 const stranger=visitor(base);assert.equal((await stranger({op:'look'})).people,undefined,'strangers see no friends until you allow it')
 const call=visitor(base);await join_(call,invite,'wren@example.invalid',()=>codeIn(said.at(-1)))
 const search=async q=>Object.values(await call({op:'characterSearch',query:q})).filter(x=>x?.id)
 assert.equal((await search('osric')).length,0,'a friend with an email is kept for that email');assert.equal((await search('tiny')).length,0,'nobody can take a child')
 const [q]=await search('quilla');assert(q.photo)
 const picture=await fetch(base+q.photo,{headers:{}});assert.equal(picture.status,404,'pictures need a sign-in')
 const at=await call({op:'characterPreview',choice:q.id});assert.equal((await call({op:'profile',character:q.id,profile:{name:at.name,style:at.style}})).status,200)
 const v=await call(),names=v.locals.map(l=>l.name).sort();assert.deepEqual(names,['Osric Bell','Tiny Bell'])
 assert.doesNotMatch(JSON.stringify(v),/sourceKey|osric@/i)
 p.close()
}
{ // If you choose to let people look around, they see who lives here, but never a child.
 put('town.json',{name:'Pebble Bay',lookAround:true});const p=await preview({port:0,dir,say(){}}),seen=await visitor(new URL(p.link).origin)({op:'look'})
 assert.deepEqual(seen.people.map(x=>x.name).sort(),['Osric Bell','Quilla Fern']);assert.doesNotMatch(JSON.stringify(seen),/Tiny Bell|osric@|Fixes lutes/i)
 p.close();put('town.json',{name:'Pebble Bay',host:'Odd',address:'https://pebble.example.org'})
}
{ // For friends, on a server.
 const data=join(dir,'data'),mail=[],env={VISITOR_ADDRESS_HEADER:'fly-client-ip'},origin='https://pebble.example.org'
 await assert.rejects(live({dir,data,env:{},port:0,listen:'127.0.0.1'}),/GMAIL_USER/)
 const told=[],open=()=>live({dir,data,env,port:0,panelPort:0,listen:'127.0.0.1',say:m=>told.push(m),send:async(to,subject,text)=>mail.push({to,subject,text})})
 let t=await open(),base='http://127.0.0.1:'+t.front.address().port,invite=t.link.split('/').pop()
 const first=t.link;assert(first.startsWith(origin+'/#join/'));assert.equal(statSync(join(data,'join-link.key')).mode&0o77,0)
 const r=await fetch(base+'/hello',{headers:{'x-forwarded-proto':'http'},redirect:'manual'});assert.equal(r.status,308);assert.equal(r.headers.get('location'),origin+'/hello')
 assert.equal((await fetch(base+'/robots.txt')).status,200)
 // Someone without the link can't get in, or find out who lives here.
 const nosy=visitor(base,origin);assert.equal((await nosy({op:'mailCode',invite:'guess',email:'x@example.invalid'})).status,403)
 const n=mail.length;assert((await nosy({op:'mailCode',email:'x@example.invalid'})).ok);assert.equal(mail.length,n)
 const osric=visitor(base,origin),me=await join_(osric,invite,'osric@example.invalid',()=>codeIn(mail.at(-1).text));assert.equal(me.welcome.name,'Osric Bell')
 assert.equal((await osric({op:'profile',profile:{name:'Osric Bell',style:me.welcome.style,bio:'Rings bells.'}})).status,200)
 // The host page shows the link and who has which character.
 const host='http://127.0.0.1:'+t.panel.address().port,page=await (await fetch(host)).text();assert(page.includes(first));assert(page.includes('osric@example.invalid'));assert(page.includes('Release'))
 t.close();await new Promise(r=>setTimeout(r,100))
 t=await open();base='http://127.0.0.1:'+t.front.address().port;assert.equal(t.link,first,'the link stays the same')
 assert(readdirSync(data).some(f=>/^save-/.test(f)))
 const back=visitor(base,origin);await back({op:'mailCode',email:'osric@example.invalid'}).then(async a=>{await new Promise(r=>setTimeout(r,50));const v=await back({op:'join',email:'osric@example.invalid',ticket:a.ticket,code:codeIn(mail.at(-1).text)});assert.equal(v.people.find(x=>x.id===v.me).bio,'Rings bells.')})
 // Someone who asks to leave is gone from the save, the backups and everyone else's messages.
 const ann=visitor(base,origin);await join_(ann,invite,'ann@example.invalid',()=>codeIn(mail.at(-1).text));assert.equal((await ann({op:'profile',profile:{name:'Ann Marrow',bio:'Counts herons.'}})).status,200)
 const v=await ann(),osricId=v.people.find(x=>x.name==='Osric Bell').id,sent=await ann({op:'chat',to:osricId,body:'Herons at dawn'})
 assert((await back()).people.some(x=>x.name==='Ann Marrow'));assert.equal(sent.status,200)
 // A neighbour can write anything in their own profile, even the leaver's hidden id. They still keep it.
 const annId=(await ann()).me;assert.equal((await back({op:'profile',profile:{name:'Osric Bell',bio:'Rings bells.',news:annId}})).status,200)
 t.close();await new Promise(r=>setTimeout(r,100))
 put('town.json',{name:'Pebble Bay',host:'Odd',address:origin,removed:['Ann@example.invalid','anne@example.invalid']})
 t=await open();assert(told.some(m=>/for good: 1 person/.test(m)));assert(told.some(m=>/signs in with anne@example/.test(m)),'a misspelled email is pointed out');assert(!told.some(m=>/signs in with ann@/.test(m)));base='http://127.0.0.1:'+t.front.address().port
 for(const f of readdirSync(data))if(/\.sqlite$/.test(f))assert.doesNotMatch(readFileSync(join(data,f),'latin1'),/ann@example|Ann Marrow|Herons|herons/,f)
 const still=visitor(base,origin),a=await still({op:'mailCode',email:'osric@example.invalid'});await new Promise(r=>setTimeout(r,50))
 const w=await still({op:'join',email:'osric@example.invalid',ticket:a.ticket,code:codeIn(mail.at(-1).text)});assert.equal(w.people.find(x=>x.id===w.me).bio,'Rings bells.');assert(!w.people.some(x=>x.name==='Ann Marrow'))
 t.close()
}
// Your own files can never be shared by accident.
const ignore=readFileSync(new URL('./.gitignore',import.meta.url),'utf8');assert(ignore.includes('My town/*'));assert(ignore.includes('!My town/*.example.json'))
console.log('Your own town passed')
process.exit()
