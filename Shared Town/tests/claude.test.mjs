import test from 'node:test'
import assert from 'node:assert/strict'
import {claudeStudio,assemble,faults,schemaFor} from '../workshop/claude.mjs'
import {chain,claudeAsk} from '../designer.mjs'
import {style,newTown,change,earlierDesigns} from '../town.mjs'
import {cases} from './claude-designs/cases.mjs'
import {replies} from './claude-designs/replies.mjs'

test('Every sample design survives saving, with no lost parts or misfit entrances',async()=>{
 for(const [name,mode,text] of cases){
  assert.deepEqual(faults(replies[name],mode),[],name)
  const patch=await claudeStudio(async()=>replies[name])(text,mode),full=style(patch)
  assert.deepEqual(style(JSON.parse(JSON.stringify(full))),full)
  for(const k of Object.keys(patch))assert.deepEqual(full[k],patch[k],name+' '+k)
 }
})
test('Hostile replies cannot carry code, markup, links or oversized shapes',()=>{
 const part={zone:'houseArt',shape:'box',color:'#ffffff',x:0,y:0,z:0,w:5,h:5,d:5,tilt:0,mirror:false}
 const bad=[{color:'url(https://x.test)'},{shape:'<script>'},{w:1e9},{x:NaN},{h:'5;alert(1)'},{zone:'__proto__'},{zone:'headArt'},{y:Infinity}]
 const patch=assemble({edits:[{key:'paint',value:'#aabbcc'},{key:'paint2',value:'x'},{key:'__proto__',value:'x'},{key:'roof',value:'<img src=x onerror=alert(1)>'},{key:'windows',value:'constructor'},{key:'shirt',value:'#ffffff'}],parts:[part,...bad.map(b=>({...part,...b})),...Array(90).fill(part)]},'house')
 assert.deepEqual(Object.keys(patch).sort(),['houseArt','paint'])
 assert(patch.houseArt.length<=24&&patch.houseArt.every(p=>p.length===10))
 assert(!/script|alert|http|url/.test(JSON.stringify(patch)))
 for(const x of [null,{},{edits:[],parts:[]}])assert.throws(()=>assemble(x,'house'))
})
test('A visible fault is sent back once and the corrected design is used',async()=>{
 const seen=[],wide=structuredClone(replies.teapot);wide.parts.find(p=>p.shape==='box').w=6;wide.parts=wide.parts.filter((p,i)=>p.shape!=='box'||i===1)
 const patch=await claudeStudio(async q=>{seen.push(q);return q.wrong?replies.teapot:wide})('A teapot','house')
 assert.equal(seen.length,2);assert.match(seen[1].wrong[0],/door and windows/);assert.equal(patch.houseArt.length,replies.teapot.parts.length)
})
test('Falls back when Claude fails, stops at the daily limit and sends only the description',async()=>{
 const quiet=console.warn;console.warn=()=>{}
 try{
  let sent=[];const client={beta:{messages:{create:async q=>{sent.push(q);return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(replies.mushroom)}]}}}}}
  const go=chain(claudeStudio(claudeAsk('fiction',{daily:1,client})),async()=>'local')
  assert.equal((await go('A mushroom','house')).shape,'mushroom')
  assert.equal(await go('A mushroom','house'),'local')
  assert.equal(sent.length,1);assert.deepEqual(sent[0].messages,[{role:'user',content:'A mushroom'}])
  await assert.rejects(chain(async()=>{throw Error('sensitive')},null)('x','house'),e=>e.status===503&&!/sensitive/.test(e.message))
  await assert.rejects(go(' ','house'),{status:400})
  assert.equal(schemaFor('avatar').additionalProperties,false)
 }finally{console.warn=quiet}
})

test('Saved Claude houses and avatars move to the Earlier lists whole',async()=>{
 const s=newTown(true),m=s.members[0],draw=async(name,mode)=>claudeStudio(async()=>replies[name])(name,mode)
 const save=(patch,now)=>{const profile=structuredClone(m.profile);Object.assign(profile.style,patch);change(s,m,{op:'profile',profile},now)}
 save(await draw('teapot','house'),10);const teapot=structuredClone(m.profile.style.houseArt)
 save(await draw('whale','house'),20)
 save(await draw('wizard','avatar'),30);const hat=structuredClone(m.profile.style.hatArt)
 save(await draw('axolotl','avatar'),40)
 const e=earlierDesigns(m)
 assert.deepEqual(e.house[0].style.houseArt,teapot);assert.deepEqual(e.avatar[0].style.hatArt,hat)
 save(e.house[0].style,50)
 assert.deepEqual(m.profile.style.houseArt,teapot);assert.equal(earlierDesigns(m).house[0].style.houseArt.length,replies.whale.parts.length)
})
