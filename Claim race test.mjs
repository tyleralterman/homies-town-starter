// Synthetic people only. Two members, one character, and the host's undo.
import {scenery} from './Group scenery.mjs'
import {createTown} from './Shared Town/server.mjs'
import {groupBook,controlPanel} from './Group pilot.mjs'
import {claimDesk} from './Claim desk.mjs'
import {openArchive} from './Town archive.mjs'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const origin='https://trial.invalid',folder=mkdtempSync(tmpdir()+'/homie-claims-')
const cast=Array.from({length:165},(_,i)=>({id:'opaque-'+i,sourceKey:'secret-'+i,name:'Person '+String(i).padStart(3,'0'),house:i?'':'Nest',tags:['Hidden interest'],friendly:i===9?{tags:['Dance','Hidden belief'],work:['Teacher','Hidden role'],offers:['Singing','Hidden money'],notes:'Hidden note'}:undefined,style:{look:i%30,shirt:'#123456'},privateNote:'DO NOT SHOW'}))
const queue=[]
let book,town
const archive=openArchive(folder)
book=groupBook(origin,async(...a)=>queue.push(a),Date.now,archive)
book.scenery=scenery(book,cast)
town=createTown({origin,invites:book.invites,guestMail:book})
book.desk=claimDesk(book)
const panel=controlPanel(async()=>book,()=>cast,async()=>async()=>{})
for(const s of [town,panel]){s.listen(0,'127.0.0.1');await once(s,'listening')}
const url='http://127.0.0.1:'+town.address().port,host='http://127.0.0.1:'+panel.address().port,invite=book.link.split('/').pop()
const post=(body,cookie='')=>fetch(url+'/api',{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify(body)})
const get=async(m,extra={})=>(await fetch(url+'/api',{headers:{cookie:m.cookie,...extra}})).json()
async function join(email){
 await post({op:'mailCode',invite,email})
 const res=await post({op:'join',invite,email,code:queue.at(-1)[2].match(/[0-9]{6}/)[0]})
 return {email,cookie:res.headers.get('set-cookie').split(';')[0]}
}
const self=v=>v.people.find(p=>p.id===v.me)
const save=(m,name,extra={},character)=>post({op:'profile',profile:{name,style:cast[0].style,...extra},...(character?{character}:{})},m.cookie)
try{
 const [ana,ben,cat]=[await join('ana@example.invalid'),await join('ben@example.invalid'),await join('cat@example.invalid')]
 // New against new.
 let res=await Promise.all([ana,ben].map(m=>save(m,'Person 000',{},'opaque-0')))
 assert.deepEqual(res.map(r=>r.status).sort(),[200,409])
 const [win,lose]=res[0].status===200?[ana,ben]:[ben,ana]
 assert.equal((await save(win,'Person 000',{},'opaque-0')).status,200,'finishing twice is not a conflict')
 const lost=await get(lose)
 assert(lost.canClaim&&!self(lost).name,'the loser can still choose')
 assert.equal((await save(lose,'Fresh Friend',{style:{look:3},bio:'Mine'})).status,200)
 // An existing member against a newcomer, for a character picked on the map.
 const seen=await get(lose),target=seen.locals.find(p=>p.name==='Person 007')
 res=await Promise.all([save(lose,target.name,{bio:'Mine'},target.id),save(cat,target.name,{},target.id)])
 assert.deepEqual(res.map(r=>r.status).sort(),[200,409])
 // Everyone is shown once, on a plot of their own, and nothing private is sent.
 const v=await get(win),all=[...v.people,...v.locals]
 assert.equal(v.locals.length,163)
 const known=v.locals.find(p=>p.name==='Person 009')
 assert.deepEqual([known.tags,known.work,known.offers],[['Dance'],['Teacher'],['Singing']])
 assert(!JSON.stringify(v).includes('Hidden'))
 assert(!v.locals.some(p=>['Person 000','Person 007'].includes(p.name)))
 assert.equal(new Set(all.map(p=>p.plot)).size,all.length)
 assert(!/secret-|opaque-|DO NOT SHOW|example\.invalid|Hidden interest|corrections/.test(JSON.stringify(v)))
 const again=await get(win,{'x-locals':v.localsRev})
 assert(!again.locals&&again.localsRev===v.localsRev)
 // The host's panel, as a browser would use it.
 const page=async()=>(await fetch(host)).text()
 await fetch(host,{method:'POST',redirect:'manual',headers:{origin:host,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf:(await page()).match(/name="csrf" value="([^"]+)/)[1],action:'gmail',email:'host@example.invalid',password:'abcdabcdabcdabcd'})})
 const html=await page()
 assert.match(html,/Fix a character claim/)
 const csrf=html.match(/name="csrf" value="([^"]+)/)[1]
 const act=async(job,fields)=>{const r=await fetch(host,{method:'POST',headers:{origin:host,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf,action:job,...fields})});return r.text()}
 const winner=book.desk.list().find(p=>p.email===win.email)
 assert.equal(winner.character,'Person 000')
 const before=structuredClone(book.world().members.find(m=>m.phone===winner.id))
 await act('release',{account:winner.id})
 let now=await get(win)
 assert(now.canClaim&&!self(now).name&&self(now).plot===before.plot,'released, same plot, can claim again')
 await act('undo',{correction:book.desk.history()[0].id})
 now=await get(win)
 assert.equal(self(now).name,'Person 000');assert(!now.canClaim)
 // Undo keeps what the member changed after the correction.
 await act('release',{account:winner.id})
 await save(win,'New Name',{style:{look:12}})
 await act('undo',{correction:book.desk.history()[0].id})
 now=await get(win)
 assert.equal(self(now).name,'New Name');assert.equal(self(now).style.look,12);assert(!now.canClaim)
 // Undo is refused once somebody else holds the character.
 await act('release',{account:winner.id})
 const other=[ana,ben,cat].find(m=>m.email!==win.email&&!book.desk.list().find(p=>p.email===m.email).character)
 const otherId=book.desk.list().find(p=>p.email===other.email).id
 book.desk.assign(otherId,'secret-0')
 assert.throws(()=>book.desk.undo(book.desk.history()[1].id),/has that character/)
 assert.throws(()=>book.desk.assign(winner.id,'secret-0'),/already has/)
 // A wrong origin or key changes nothing.
 const count=book.desk.history().length
 assert.equal((await fetch(host,{method:'POST',headers:{origin:'https://elsewhere.invalid','content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf,action:'release',account:otherId})})).status,403)
 assert.equal(book.desk.history().length,count)
 // The member can't reach any of it from the town.
 assert.notEqual((await post({op:'release',account:winner.id},win.cookie)).status,200)
 console.log('PASS: simultaneous claims, retry, privacy, unique homes, release, reassign and undo')
}finally{town.close();panel.close();setTimeout(()=>rmSync(folder,{recursive:true,force:true}),300)}
