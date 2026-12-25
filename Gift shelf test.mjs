// The limits on 3D gifts, and taking one off the shelf from the host page.
// Made-up people and a temporary folder only. No email is sent and no AI is called.
process.env.NODE_TEST_CONTEXT='1' // Never use the real drawing key.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createTown} from './Shared Town/server.mjs'
import {groupBook,controlPanel} from './Group pilot.mjs'
import {scenery} from './Group scenery.mjs'
import {openArchive} from './Town archive.mjs'
import {giftReply} from './Shared Town/workshop/claude.mjs'
const origin='https://trial.invalid',dir=mkdtempSync(join(tmpdir(),'gifts-')),mail=[],archive=openArchive(dir)
const book=groupBook(origin,async(...m)=>{mail.push(m)},Date.now,archive)
book.scenery=scenery(book,[{id:'r0',sourceKey:'made-up-1',order:'o',name:'Raven Reed',house:'',tags:['Chess'],style:{look:1}}],join(dir,'p'))
const town=createTown({origin,invites:book.invites,guestMail:book}),host=controlPanel(async()=>book,()=>[],async()=>async()=>{})
for(const x of [town,host]){x.listen(0,'127.0.0.1');await once(x,'listening')}
try{
 const url='http://127.0.0.1:'+town.address().port,desk='http://127.0.0.1:'+host.address().port,invite=book.link.split('/').pop()
 const api=async(b,cookie='')=>{const r=await fetch(url+'/api',{method:b?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},...(b?{body:JSON.stringify(b)}:{})});return{status:r.status,v:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
 const enter=async(email,name)=>{await api({op:'mailCode',invite,email});const c=(await api({op:'join',invite,email,code:mail.at(-1)[2].match(/\d{6}/)[0]})).cookie;if(name)assert.equal((await api({op:'profile',profile:{name}},c)).status,200);return c}
 const ann=await enter('a@example.invalid','Ann'),bo=await enter('b@example.invalid','Bo'),new1=await enter('c@example.invalid')
 // Someone partway through joining can't spend the town's gifts.
 const early=await api({op:'giftPreview',description:'x'},new1);assert.notEqual(early.status,200);assert.match(early.v.error,/Finish joining/)
 // Eight 3D gifts a day on the shelf. A refused one doesn't count, and emoji ones still work.
 const g=giftReply(Object.values(JSON.parse(readFileSync(new URL('./Shared Town/tests/claude-designs/gift-replies.json',import.meta.url))))[0]),add=(name,more={})=>api({op:'addGift',design:{...g,...more,name}},ann)
 assert.equal((await add('Gift 0')).status,200);assert.equal((await add('Gift 0')).status,409)
 for(let i=1;i<8;i++)assert.equal((await add('Gift '+i)).status,200)
 assert.equal((await add('Gift 8')).status,429);assert.equal((await add('Flat one',{model:undefined})).status,200)
 const made=async()=>(await api({op:'giftShelf'},bo)).v.gifts.filter(x=>x.made).map(x=>x.name)
 assert.equal((await made()).length,9)
 // Bo is given one, then the owner takes it off the shelf.
 const id=(await api({op:'giftShelf'},ann)).v.gifts.find(x=>x.name==='Gift 3').id,to=(await api(null,bo)).v.me
 assert.equal((await api({op:'gift',to,variant:id,body:'hi'},ann)).status,200)
 let page=''
 const press=async form=>{const csrf=page.match(/name="csrf" value="([^"]+)"/)[1];await fetch(desk,{method:'POST',headers:{origin:desk},body:new URLSearchParams({csrf,...form})});page=await(await fetch(desk)).text()}
 page=await(await fetch(desk)).text();await press({action:'gmail',email:'host@example.invalid',password:'made up'})
 assert.match(page,/Take a gift off the shelf/)
 await press({action:'giftOff',gift:'Gift 3'});assert(!(await made()).includes('Gift 3'));assert.match(page,/Put it back/)
 assert((await api(null,bo)).v.gifts.find(x=>x.id===id).model);assert((await api({op:'gift',to,variant:id,body:''},ann)).status>=400)
 assert.equal(archive.read().gifts.length,9)
 await press({action:'giftOn',gift:id});assert((await made()).includes('Gift 3'))
 // Friends have no such button.
 for(const op of ['giftOff','giftOn','shelve'])await api({op,gift:'Gift 3',id},ann);assert((await made()).includes('Gift 3'))
 if(process.env.PAGE)await press({action:'giftOff',gift:'Gift 3'}),(await import('node:fs')).writeFileSync(process.env.PAGE,page)
 console.log('Gift limits and the owner’s shelf passed')
}finally{town.closeAllConnections();host.closeAllConnections();town.close();host.close();try{archive.close()}catch{};rmSync(dir,{recursive:true,force:true})}
process.exit(process.exitCode||0)
