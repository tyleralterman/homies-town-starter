// Shared-interest ("kindred") activities: original/own-kin.js. Made-up people only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const src=readFileSync(new URL('../original/own-kin.js',import.meta.url),'utf8')
const engine=readFileSync(new URL('../original/engine.js',import.meta.url),'utf8')
const box=vm.createContext({window:{},ownOutdoors:['green','garden','home','dance','music','stage','circus','hosting'],ownKin:{},ownAlong:['step','sketch'],
 ownParts:{},ownMake:{},ownBeat:{},ownNote:()=>{},ownEye:()=>false,ownShared:()=>[],ownPull:()=>0,Math,Set,Map,WeakMap,Object,Array,Number})
vm.runInContext(src+';globalThis.t={kinShown,kinLabel,kinStreet,kinBook,kinOf,kinBoth,kinChoices,kinPiece,kinWorkshop,kinFit,kinCall,kinClosed,kinParts,ownMake,ownBeat}',box)
const {kinShown,kinLabel,kinStreet,kinBook,kinOf,kinBoth,kinChoices,kinWorkshop,kinPiece,kinFit,kinCall,kinClosed,kinParts,ownMake,ownBeat}=box.t
const person=(kin,confirmed=[],toddler=false)=>({h:{toddler},muse:{kin,confirmed,themes:[]}})
test('two people with the same interest get its activity, and strangers get none',()=>{
 const a=person(['butoh','dance']),b=person(['Butoh']),c=person(['accounting'])
 assert.equal(kinBoth(a,b),1);assert.equal(kinBoth(a,c),0)
 assert.equal(kinWorkshop([a,b],'street',.1).title,'Moving under falling petals')
 assert.equal(kinWorkshop([a,c],'street',.1),undefined);assert.equal(kinPiece([a,c],'green',.1),undefined)
 assert.ok(kinFit(a,b)>0);assert.equal(kinFit(a,c),0)
 assert.ok(kinCall(a,[b])>1);assert.equal(kinCall(a,[c]),1);assert.equal(kinCall(c,[a,b]),1)
})
test('a particular interest comes before common ground, and common ground needs both',()=>{
 const a=person(['software'],['books']),b=person(['coding'],['books']),c=person([],['books']),d=person([],['food'])
 assert.equal(kinWorkshop([a,b],'coffee',0).title,'Chasing a bug round a laptop')
 assert.equal(kinWorkshop([a,c],'coffee',0).title,'Swapping favourite books')
 assert.equal(kinWorkshop([c,d],'coffee',0),undefined)
})
test('a guest in a group watches or claps and keeps no part',()=>{
 const w=kinWorkshop([person(['accounting']),person(['clown']),person(['clowning'])],'green',0)
 assert.equal(w.title,'Honking through a clown bit');assert.deepEqual([...w.roles],['honk','honk','watch'])
})
test('children and people who have not finished joining take no part',()=>{
 assert.equal(kinOf(person(['butoh'],['books'],true)).size,0)
 assert.equal(kinOf({h:{},muse:{}}).size,0);assert.equal(kinOf({h:{}}).size,0)
 assert.equal(kinWorkshop([person(['butoh'],[],true),person(['butoh'])],'green',0),undefined)
 assert.match(engine,/muse:\{kin:child\?\[\]:own\.kin\|\|\[\],confirmed:child\?\[\]:own\.confirmedThemes\|\|\[\]/)
})
test('closed subjects never count, in words or in captions',()=>{
 for(const w of ['dance therapy','healing arts','spiritual teacher','dating coach','psychedelic research','crypto founder','parenting writer','teaching kids'])
  assert.equal(kinOf(person([w])).size,0,w)
 for(const [key,,,...acts] of kinBook)for(const [caption] of acts){assert.ok(!kinClosed.test(caption),caption);assert.match(caption,/^[A-Za-z' ]{6,48}$/)}
 assert.ok(!kinBook.some(r=>r[0]==='theme:wonder'))
 // Only the card's own lists feed it: never notes, communities, beliefs or places.
 assert.match(engine,/kin:joined\(p\.tags,\.\.\.\['interests','skills','work','offers','projects'\]/)
})
test('every caption is unique and every new object has a maker and a mover',()=>{
 const caps=kinBook.flatMap(r=>r.slice(3).map(a=>a[0]));assert.equal(new Set(caps).size,caps.length)
 for(const [mode,[,object]] of Object.entries(kinParts)){assert.equal(typeof ownMake[object],'function',mode);assert.equal(typeof ownBeat[object],'function',mode)}
 const known=new Set([...Object.keys(kinParts),'band'])
 for(const m of new Set(kinBook.flatMap(r=>r.slice(3).flatMap(a=>a.slice(1)))))assert.ok(known.has(m)||new RegExp("[ ,{]"+m+":\\[").test(engine)||['clap','watch','point','bow','pose'].includes(m),m)
})
test('in the street a pair with a shared subject sometimes talks instead, and otherwise does the activity',()=>{
 const a=person(['butoh']),b=person(['butoh'])
 box.talkTopics=()=>['Butoh']
 assert.equal(kinStreet([a,b],'street',.1),undefined)
 assert.equal(kinStreet([a,b],'street',.9).title,'Moving under falling petals')
 box.talkTopics=()=>[]
 assert.equal(kinStreet([a,b],'street',.1).title,'Moving under falling petals')
})
test('the card names the shared interest for those who share it, never for a guest',()=>{
 for(const [key] of kinBook)assert.match(kinLabel[key]||'',/^[A-Za-z0-9 ]{2,30}$/,key)
 const a=person(['film']),g=person(['accounting'])
 assert.equal(kinShown(a,{caption:'Screening rough cuts'}),'Film')
 assert.equal(kinShown(g,{caption:'Screening rough cuts'}),'')
 assert.equal(kinShown(a,{caption:'Walking'}),'')
})
