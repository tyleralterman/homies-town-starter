import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {giftModel,readModel,most} from '../workshop/gift-model.mjs'
import {giftDesign,originals} from '../workshop/gifts.mjs'
import {claudeStudio,giftReply,schemaFor} from '../workshop/claude.mjs'
import {chain,claudeAsk} from '../designer.mjs'
import {newTown,change,snapshot,onShelf,shelve,most3D} from '../town.mjs'
const saved=JSON.parse(readFileSync('tests/claude-designs/gift-replies.json','utf8')),elf=saved['A tiny street-dancing helper elf']

test('Every saved 3D gift keeps all its pieces and survives saving',async()=>{
 for(const [text,reply] of Object.entries(saved)){
  const g=await claudeStudio(async()=>reply)(text,'gift')
  assert.equal(g.model.parts.length,reply.parts.length,text);assert.equal(g.model.joints.length,reply.joints.length,text)
  assert.deepEqual(giftDesign(JSON.parse(JSON.stringify(g))),g)
  assert(JSON.stringify(g).length<9000,text)
  const s=newTown(true),m=s.members[0]
  change(s,m,{op:'addGift',design:{...g,extra:'<script>'}})
  assert.deepEqual(s.gifts[0].model,g.model);assert.equal(s.gifts[0].extra,undefined)
 }
})
test('Older gifts still work, with no 3D shape',()=>{
 for(const g of originals)assert(giftDesign(g)&&!('model' in giftDesign(g)))
 assert.equal(giftDesign({...originals[0],art:{vessel:'bottle',subject:'lighthouse',sparks:true}}).art.vessel,'bottle')
})
test('A 3D gift can carry only listed words, colours and bounded numbers',()=>{
 const good=giftReply(elf).model,bad=change=>{const m=structuredClone(good);change(m);return giftModel(m)}
 assert(giftModel(good))
 for(const change of [m=>m.parts[0][1]='<img>',m=>m.parts[0][1]='constructor',m=>m.parts[0][2]='url(x)',m=>m.parts[0][3]='toString',m=>m.parts[0][4]=NaN,m=>m.parts[0][7]=1e9,m=>m.parts[0][7]='5',m=>m.parts[0][0]=99,m=>m.parts[0].push('x'),
  m=>m.joints[0][0]=0,m=>m.joints[1][0]=5,m=>m.joints[0][4]=[['turn','swing',1e6,1,0]],m=>m.joints[0][4]=[['__proto__','swing',1,1,0]],m=>m.joints[0][4]=Array(9).fill(['up','swing',1,1,0]),
  m=>m.parts=Array(most.parts+1).fill(m.parts[0]),m=>m.joints=Array(most.joints+1).fill([-1,0,0,0,[]]),m=>m.fx='x',m=>m.show='x',m=>m.parts=[]])assert.equal(bad(change),undefined,String(change))
 assert.deepEqual(Object.keys(bad(m=>m.extra='alert(1)')).sort(),['fx','joints','parts','show'])
 for(const x of [null,'x',[],{},{joints:{},parts:{}}])assert.equal(giftModel(x),undefined)
 assert.throws(()=>giftReply({...elf,parts:[]}),{status:400})
 const odd=readModel({joints:['a stand 0 1 0 ; turn swing 5 2 0 ; alert(1)','a stand 0 0 0','b nobody 0 0 0'],parts:[...elf.parts.map(p=>p.replace(/^\S+/,'a')),'zz ball #fff gloss 1 2 3 4 5 6','a ball #ffffff gloss 1 2 3 4 5 six'],fx:'boom',show:'?'})
 assert.equal(odd.joints.length,1);assert.equal(odd.parts.length,elf.parts.length);assert.equal(odd.fx,'none')
 assert(!/['"<>]/.test(giftReply({...elf,name:'<b>"Elf\'s" hat</b>'}).name))
})
test('Gifts have their own daily share and send only the description',async()=>{
 const quiet=console.warn;console.warn=()=>{}
 try{
  const sent=[],client={beta:{messages:{create:async(q,o)=>{sent.push([q,o]);return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(elf)}]}}}}}
  let now=Date.UTC(2026,0,1);const ask=claudeAsk('fiction',{daily:4,gifts:1,client,now:()=>now}),go=chain(claudeStudio(ask),null)
  assert((await go('An elf','gift')).model)
  assert.deepEqual(sent[0][0].messages,[{role:'user',content:'An elf'}]);assert.equal(sent[0][0].output_config.effort,'low')
  await assert.rejects(go('An elf','gift'),e=>e.status===429&&/tomorrow/.test(e.message));assert.equal(sent.length,1)
  // Someone joining can still have a house drawn.
  await go('A house','house').catch(()=>{});assert(sent.length>1);assert.equal(sent[1][1],undefined)
  now+=86400000;assert((await go('An elf','gift')).model)
  assert.equal(schemaFor('gift').additionalProperties,false)
 }finally{console.warn=quiet}
})

test('A full shelf drops the oldest unused gift and never one a friend was given',()=>{
 const s=newTown(true),[m,p]=s.members,g=giftReply(elf),add=i=>{change(s,m,{op:'addGift',design:{...g,name:'Elf '+i}});return s.gifts[0].id}
 let clock=Date.now();const give=id=>{p.gift=false;change(s,m,{op:'gift',to:p.id,variant:id,body:''},clock+=600000)},has=id=>snapshot(s,p).gifts.find(x=>x.id===id)?.model
 const first=add('first'),spare=add('second');give(first)
 for(let i=0;i<most3D-2;i++)add(i)
 assert.equal(onShelf(s).length,most3D)
 add('last');assert.equal(onShelf(s).length,most3D)
 assert(has(first));assert(!s.gifts.some(x=>x.id===spare));assert.equal(s.gifts[0].name,'Elf last')
 // Every gift has been given to someone: the oldest leaves the shelf, and its friend keeps it.
 for(const x of onShelf(s))if(x.id!==first)give(x.id)
 add('extra');assert.equal(onShelf(s).length,most3D);assert(!onShelf(s).some(x=>x.id===first));assert(s.gifts.find(x=>x.id===first).model)
})
test('The owner can take a gift off the shelf and put it back',()=>{
 const s=newTown(true),[m,p]=s.members;change(s,m,{op:'addGift',design:giftReply(elf)})
 const {id}=s.gifts[0];change(s,m,{op:'gift',to:p.id,variant:id,body:''});shelve(s,id,false)
 assert(!onShelf(s).length);assert(snapshot(s,p).gifts.some(x=>x.id===id&&x.model))
 p.gift=false;const later=Date.now()+600000;assert.throws(()=>change(s,m,{op:'gift',to:p.id,variant:id,body:''},later),/choose a gift/);assert.throws(()=>shelve(s,id,false))
 shelve(s,id,true);change(s,m,{op:'gift',to:p.id,variant:id,body:''},later)
})
test('Each of the 90 ready-made gifts has a sound shape of its own',()=>{
 const ready=JSON.parse(readFileSync(new URL('../web/ready-gifts.json',import.meta.url),'utf8'))
 assert.deepEqual(Object.keys(ready).sort(),originals.map(g=>g.id).sort())
 for(const [id,m] of Object.entries(ready)){assert.deepEqual(giftModel(m),m,id);assert(m.parts.length>=20,id)}
 // The shelf itself stays light. Shapes come from their own file.
 assert(!JSON.stringify(originals).includes('parts'))
})
