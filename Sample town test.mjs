// The sample residents show up, can be claimed, and carry nothing they shouldn't.
import assert from 'node:assert/strict'
import {sample} from './Sample town.mjs'
import {privateCandidates} from './Email invitations.mjs'
const mail=[],town=await sample({port:0,say:m=>mail.push(m)}),url=new URL(town.link),origin=url.origin,invite=url.hash.split('/').pop()
let cookie=''
const call=async body=>{const r=await fetch(origin+'/api',body?{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)}:{headers:{cookie}});const set=r.headers.get('set-cookie');if(set){assert(!/Secure/.test(set));cookie=set.split(';')[0]}return {status:r.status,...await r.json()}}
try{
 assert.equal((await fetch(origin+'/')).status,200)
 assert.equal((await fetch(origin+'/map.js')).status,200,'run npm run build first')
 const email='wren@example.invalid'
 assert((await call({op:'mailCode',invite,email})).ok)
 const me=await call({op:'join',invite,email,code:mail.at(-1).match(/\b\d{6}\b/)[0]});assert(me.me&&me.canClaim)
 const [found]=await call({op:'characterSearch',query:'bramble'}).then(r=>Object.values(r).filter(x=>x?.id))
 assert.equal(found.name,'Bramble Okonjo')
 const look=await call({op:'characterPreview',choice:found.id})
 const joined=await call({op:'profile',character:found.id,profile:{name:look.name,style:look.style}});assert.equal(joined.status,200)
 const view=await call(),names=view.locals.map(p=>p.name)
 assert.equal(names.length,privateCandidates().length-1);assert(!names.includes('Bramble Okonjo'))
 assert(!JSON.stringify(view.locals).includes('sourceKey'))
 assert.equal(new Set(view.locals.map(p=>p.plot)).size,names.length)
 console.log('Sample town passed: '+names.length+' made-up neighbours')
}finally{town.close()}
process.exit()
