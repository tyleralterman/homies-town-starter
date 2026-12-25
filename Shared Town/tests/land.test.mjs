import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {enrol,change,homeOf,newTown,snapshot} from '../town.mjs'
import {homePlots,buildPlots,clubPlots,farPlots,publicPlaces} from '../places/index.mjs'
import {crowd} from './crowd.mjs'
const read=n=>fs.readFileSync(new URL('../engine/'+n+'.js',import.meta.url),'utf8')
const {growth,wards}=new Function('mix','sin',read('growth')+read('wards')+';return {growth,wards}')((a,b,t)=>a+(b-a)*t,Math.sin)
test('The land grows after the 172 homes, in the order the wards are painted, and nobody moves',()=>{
 const all=[...homePlots,...buildPlots,...clubPlots,...publicPlaces.map(p=>p.plot),...farPlots];assert.equal(new Set(all).size,all.length,'no plot is counted twice')
 assert.deepEqual(wards.flatMap(w=>w.plots.map(p=>p.id)),farPlots);assert.equal(growth.first,farPlots[0]);assert.equal(growth.wards,wards.length)
 const s=crowd(),before=s.members.map(p=>[p.id,p.plot]);assert.equal(snapshot(s,s.members[0]).land,217)
 for(let i=0;i<30;i++){const m=enrol(s,'more-'+i);change(s,m,{op:'profile',profile:{name:'More '+i}},1);assert.equal(homeOf(m),218+i)}
 assert.deepEqual(s.members.slice(0,172).map(p=>[p.id,homeOf(p)]),before);assert.equal(snapshot(s,s.members[0]).land,247)
 assert.equal(enrol(s,'more-3').phone,'more-3');assert.equal(newTown(false).members.length,0)
})
test('Homes in the wards keep their distance from each other and the water',()=>{
 const plots=wards.flatMap(w=>w.plots);for(const [i,a] of plots.entries())for(const b of plots.slice(i+1))assert(Math.hypot(a.u-b.u,a.d-b.d)>4.6,a.id+' and '+b.id)
})
test('The painted wards never change under people who live there',()=>{
 // People live on these plots. Add a fifth ward after them. Never edit or repaint the first four differently.
 assert.equal(createHash('sha256').update(JSON.stringify(wards.slice(0,4).map(w=>w.plots))).digest('hex').slice(0,16),'7a52f27246990c4f')
 for(let k=1;k<=growth.wards;k++)for(const f of ['bg0','bg1','bg2','bg3','bg4','bg5','depth'])assert(fs.existsSync(new URL('../terrain/'+f+'-'+k+(f==='depth'?'.png':'.webp'),import.meta.url)))
})
