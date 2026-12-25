// What a stranger who has read all of this code may try. Made-up people, nothing is sent.
// Run from Shared Town: node '../Security test.mjs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {scenery} from './Group scenery.mjs'
import {phoneDesk} from './Phone sign-in.mjs'
import {DatabaseSync} from 'node:sqlite'
import {style,keepDesigns} from './Shared Town/town.mjs'
process.env.NODE_TEST_CONTEXT??='1'
const real=Date.now;let ahead=0;Date.now=()=>real()+ahead
const ten=600001,day=86400001,ok=t=>console.log('ok  '+t)
const origin='https://trial.invalid'
async function open(){
 const mail=[],book=groupBook(origin,async(...m)=>{mail.push(m)})
 book.scenery=scenery(book,[{id:'r0',sourceKey:'made-up-901',name:'Raven Reed',house:'',tags:[],style:{},friendly:{}},{id:'r1',sourceKey:'made-up-902',name:'Little One',claim:false,house:'',tags:[],style:{},friendly:{}}],'/nowhere')
 const town=createTown({origin,invites:book.invites,guestMail:book});town.listen(0,'127.0.0.1');await once(town,'listening')
 const url='http://127.0.0.1:'+town.address().port,invite=book.link.split('/').pop()
 const api=async(b,{cookie='',ip='10.0.0.1',headers={}}={})=>{const r=await fetch(url+'/api',{method:b?'POST':'GET',headers:{origin,cookie,'content-type':'application/json','cf-connecting-ip':ip,...headers},body:b?JSON.stringify(b):undefined});return{status:r.status,v:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||'',headers:r.headers}}
 const enter=async(email,ip)=>{assert.equal((await api({op:'mailCode',invite,email},{ip})).status,200);const r=await api({op:'join',invite,email,code:mail.at(-1)[2].match(/\d{6}/)[0]},{ip});assert.equal(r.status,200);return r.cookie}
 return {town,mail,invite,api,enter}
}
{
 const {town,mail,invite,api,enter}=await open()
 await enter('friend@example.invalid','10.0.0.9');ahead+=day
 const before=mail.length
 // With the link or without it, from many networks: one address never gets more than ten codes a day.
 for(let i=0;i<140;i++){ahead+=ten;for(const more of [{invite},{}])await api({op:'mailCode',email:'friend@example.invalid',...more},{ip:'10.1.'+i+'.1'})}
 assert.equal(mail.length-before,10);ok('one address gets ten codes a day at most, so guessing is hopeless')
 ahead+=day
 // One network can't use up the codes for someone else's address.
 for(let i=0;i<30;i++){ahead+=ten;await api({op:'mailCode',email:'friend@example.invalid'},{ip:'10.6.6.6'})}
 assert.equal((await api({op:'mailCode',email:'friend@example.invalid'},{ip:'10.0.0.9'})).status,200);ok('one network can’t lock a friend out of their own address')
 ahead+=day
 // Or the whole town's.
 let sent=0;for(let i=0;i<200;i++){if(i%25===0)ahead+=ten;if((await api({op:'mailCode',invite,email:'x'+i+'@example.invalid'},{ip:'10.6.6.6'})).status===200)sent++}
 assert(sent<=100,'sent '+sent);ahead+=ten
 assert.equal((await api({op:'mailCode',invite,email:'newfriend@example.invalid'},{ip:'10.0.0.8'})).status,200);ok('one network can’t use up the town’s sign-in emails')
 ahead+=day
 let last;for(let i=0;i<101;i++)last=await api({op:'join',invite,email:'friend@example.invalid',code:'000000'},{ip:'10.6.6.7'})
 assert.equal(last.status,429);ok('wrong codes from one network run out')
 town.close()
}
{
 const {town,api,enter}=await open(),cookie=await enter('ann@example.invalid'),save=(profile,more={})=>api({op:'profile',profile:{name:'Ann',tags:[],...profile},...more},{cookie})
 assert.equal((await save({})).status,200)
 for(const headers of [{origin:'https://evil.invalid'},{'content-type':'text/plain'}])assert.equal((await api({op:'seen'},{cookie,headers})).status,403)
 assert.match((await api()).headers.get('strict-transport-security'),/max-age/);ok('other sites can’t act for a member, and browsers stay on https')
 for(const choice of ['r1','local-1'])assert.equal((await api({op:'profile',profile:{name:'x'},character:choice},{cookie})).status,409)
 ok('a child’s character can’t be claimed')
 for(const url of ['javascript:alert(1)','data:text/html,x','https://a:b@example.invalid/'])assert.equal((await save({links:[{url}]})).status,400)
 const drawn=style({structure:[['house','<path d="M0 0" onload="x" fill="url(#a)"/><script>x</script><image href="https://evil.invalid"/>'],['house','<circle r="9"/>'],['house','<circle r="8"/>']],paint:'red;background:url(//evil.invalid)'})
 assert.deepEqual(drawn.structure,[['house','<path d="M0 0"/>']]);assert.match(drawn.paint,/^#[a-f0-9]{6}$/);ok('links and drawings keep only harmless parts')
 let n=0;while((await api({op:'seen'},{cookie})).status===200&&n<700)n++
 assert(n>500&&n<=600,'saves '+n);ok('one page can’t keep the town busy saving')
 town.close()
}
{
 // Forty of the largest designs the checks allow.
 const m={profile:{style:style({})}},line=i=>'<path d="M'+Array.from({length:370},(_,k)=>(k*7+i)%99).join(' ')+'"/>'
 for(let i=0;i<45;i++){const was=m.profile;m.profile={style:style({look:i%30,sculpt:['head','chest','back','ride'].map(k=>[k,Array.from({length:6},(_,j)=>line(i+j)).join('')])})};keepDesigns(m,was,i)}
 const size=JSON.stringify(m.earlier).length
 assert(size<210000&&m.earlier.avatar.length>3,size+' '+m.earlier.avatar.length);ok('earlier designs can’t fill the saved town')
}
{
 // The drawing service is a stand-in that always fails, so this costs nothing.
 process.env.TOWN_CLAUDE_KEY='made-up';process.env.TOWN_STUDIO_DIR='/nowhere'
 const net=globalThis.fetch;globalThis.fetch=(u,...a)=>String(u?.url||u).startsWith('http://127.0.0.1')?net(u,...a):Promise.reject(Error('offline'))
 const warn=console.warn;console.warn=()=>{}
 const {town,api,enter}=await open(),cookie=await enter('bo@example.invalid');let tried=0
 for(let i=0;i<40;i++){if(i%10===0)ahead+=ten;if((await api({op:'avatarPreview',description:'a hat'},{cookie})).status!==429)tried++}
 console.warn=warn;assert.equal(tried,25);ok('one member can’t use up the town’s drawings for the day')
 town.close()
}
{
 // Someone with a phone of their own, but no way into anyone else's inbox. A made-up desk, with no texts or emails sent.
 const desk=phoneDesk({db:new DatabaseSync(':memory:'),secret:'k'.repeat(44),origin:'https://trial.invalid',slowest:1,log(){}}),day=864e5,ten=6e5
 const world={members:[{phone:'friend',profile:{name:'Fern'}}]},emails={friend:'fern@example.invalid'};let mails=0,clock=0,made=0
 desk.attach({world:()=>world,emailOf:id=>emails[id]||'',idOf:e=>Object.keys(emails).find(k=>emails[k]===e),normalize:e=>e,preview(){},invites:new Set(['x'.repeat(32)]),addPhone:()=>{const id='empty'+made++;world.members.push({phone:id,profile:{name:''}});return id},start:async()=>{mails++}})
 desk.connect({start:async()=>'v',checkCode:async()=>true})
 const counts=new Map(),rate=(k,n,period)=>{const c=counts.get(k);if(!c||c.until<=clock)counts.set(k,{n:1,until:clock+period});else if(++c.n>n)throw Object.assign(Error('later'),{status:429})}
 const ask=(b,from,m)=>desk.handle(b,{m,rate,from}).then(r=>r,e=>{if(e.status===429)return 0;throw e}),phone='+12025550123',invite='x'.repeat(32)
 const {send:{ticket}}=await ask({op:'phoneCode',phone,invite},'a');await new Promise(r=>setTimeout(r,5))
 const {send:{proof}}=await ask({op:'phoneJoin',phone,invite,ticket,code:'123456'},'a')
 for(let i=0;i<12;i++){clock+=ten;await ask({op:'phoneEmail',proof,email:emails.friend},'a')}
 await new Promise(r=>setTimeout(r,5));assert.equal(mails,6);assert(await ask({op:'phoneEmail',proof,email:emails.friend},'b'));ok('a stranger with a phone can’t use up a friend’s email codes')
 const {enter}=await ask({op:'phoneNew',proof},'a'),m=world.members.find(p=>p.phone===enter);let n=0
 for(let i=0;i<60;i++)if(await ask({op:'phoneAgain'},'a',m))n++
 assert.equal(n,20);ok('asking to connect an account again has a limit')
}
console.log('PASS: security');process.exit()
