import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {yearDay} from '../skins/weather.mjs'
import {skins,skinToday,validateSkins} from '../skins/index.mjs'

test('The holiday village runs from December 1 through January 3, New York time, and a season follows',()=>{
 const id=iso=>skinToday(new Date(iso))?.id
 assert.equal(id('2026-12-01T04:59:00Z'),'autumn')
 assert.equal(id('2026-12-01T05:01:00Z'),'holiday')
 assert.equal(id('2026-12-24T12:00:00Z'),'holiday')
 assert.equal(id('2027-01-04T04:59:00Z'),'holiday')
 assert.equal(id('2027-01-04T05:01:00Z'),'winter')
 assert.equal(id('2027-07-01T12:00:00Z'),'summer')
 assert.equal(id('2027-12-25T12:00:00Z'),'holiday')
})
test('Fireworks appear only on December 31 and January 1',()=>{
 const night=skins.find(s=>s.id==='holiday').night
 assert.equal(night(new Date('2026-12-25T03:00:00Z')),null)
 assert.equal(night(new Date('2027-01-01T04:59:00Z')),'fireworks')
 assert.equal(night(new Date('2027-01-02T12:00:00Z')),null)
})
test('Skins are validated and never touch members or saves',()=>{
 validateSkins(skins)
 assert.throws(()=>validateSkins([{id:'classic',name:'x'}]))
 assert.throws(()=>validateSkins([{id:'spring',name:'Spring',land:{tones:['#ffffff']}}]))
 assert.throws(()=>validateSkins([skins[0],skins[0]]))
 for(const f of ['../server.mjs','../town.mjs'])assert.doesNotMatch(readFileSync(new URL(f,import.meta.url),'utf8'),/skins\//)
})
test('The light survey stays small and inside the valley',()=>{
 const {trees,roofs,lamps}=JSON.parse(readFileSync(new URL('../dist/marks.json',import.meta.url)))
 assert(trees.length>1500&&trees.length<8000&&roofs.length>300&&roofs.length<2500)
 assert(lamps.length>60&&lamps.length<1500)
 for(const p of [...trees,...roofs])assert(p.length===4&&p.every(Number.isFinite)&&Math.abs(p[0])<3200&&p[1]>-60&&p[1]<700)
})
test('Every day of the year has a season, and none of them breaks partway through',()=>{
 for(let i=0;i<366;i++){
  const now=new Date(Date.UTC(2028,0,1,17)+i*864e5),s=skinToday(now)
  assert(s,'no look on '+now.toISOString())
  if(!s.at)continue
  const look=s.at(yearDay(+now))
  assert(look.land.tones.length===6&&look.land.tones.every(c=>/^#[0-9a-f]{6}$/.test(c))&&look.land.amount<=1)
  for(let r=0;r<1;r+=.09)for(let q=0;q<1;q+=.09){const c=look.leaves(r,q,.5,1);assert(c===null||/^#[0-9a-f]{6}$/.test(c))}
 }
})
