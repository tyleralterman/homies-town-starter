import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {ownCrew} from '../places/own-crew.mjs'
const list={'big-barn':{crew:[{key:'k1',spot:'porch'},{key:'k2',spot:'yard,porch'},{key:'k3',spot:'porch'}],boards:{porch:'Wren’s|Porch'}}}
const scenery={idOf:k=>({k1:'local-1',k2:'local-2',k3:'local-3'})[k]||''}
const view=()=>({places:[{id:'big-barn',name:'Big Barn'},{id:'pond',name:'Pond'}]})
test('a place says who belongs there by the ids a friend already has',()=>{
 const v=view();ownCrew(v,new Set(['m1','local-2']),{members:[{id:'m1',character:'k1',profile:{name:'Wren'}}]},scenery,list)
 assert.deepEqual(v.places[0],{id:'big-barn',name:'Big Barn',crew:{m1:'porch','local-2':'yard,porch'},boards:{porch:'Wren’s|Porch'}})
 assert.deepEqual(v.places[1],{id:'pond',name:'Pond'});assert(!/"k\d"/.test(JSON.stringify(v)))
})
test('someone hidden or gone is left out, and a half-joined member is not used',()=>{
 const v=view();ownCrew(v,new Set(),{members:[{id:'m1',character:'k1',profile:{name:''}}]},scenery,list);assert.deepEqual(v.places[0].crew,{})
})
test('a town without people of its own still works',()=>{const v=view();ownCrew(v,new Set(),{members:[]},undefined,list);assert.deepEqual(v.places[0].crew,{})})
test('the page anyone can download names nobody who belongs somewhere',async t=>{
 const f=new URL('../places-private/family.mjs',import.meta.url);if(!existsSync(f))return t.skip('no landmarks of its own')
 const {crews}=await import(f),page=readFileSync(new URL('../dist/map.js',import.meta.url),'utf8')
 for(const c of Object.values(crews)){for(const {key} of c.crew)assert(!page.includes(key));for(const b of Object.values(c.boards||{}))assert(!page.includes(b.split('’')[0]+'’s'))}
})
test('someone busy elsewhere comes when they are free',()=>{
 const later={'big-barn':{crew:[{key:'k1',spot:'porch',from:'2030-01-01T00:00:00Z'}]}},at=d=>{const v=view();ownCrew(v,new Set(['local-1']),{members:[]},scenery,later,Date.parse(d));return v.places[0].crew}
 assert.deepEqual(at('2029-12-31T23:00:00Z'),{});assert.deepEqual(at('2030-01-01T00:01:00Z'),{'local-1':'porch'})
})
