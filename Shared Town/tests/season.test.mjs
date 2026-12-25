import test from 'node:test'
import assert from 'node:assert/strict'
import {change,snapshot,message,spontaneous,enrol} from '../town.mjs'
import {crowd,day,start} from './crowd.mjs'

test('Four simulated weeks at plot capacity, two independent towns',()=>{
 for(const s of [crowd(),crowd()]){
  const cast=s.members
  assert.equal(new Set(cast.map(p=>p.plot)).size,172)
  for(let d=1;d<=28;d++){
   const now=start+day*d
   const notices=spontaneous(s,now)
   assert.equal(notices.length,d===1?86:0,'one waits unread, so no more come')
   for(const [i,m] of cast.entries()){
    const peer=cast[(i+d)%cast.length]
    const gift=d%2===1
    const [event]=change(s,m,{to:peer.id,op:gift?'gift':'prank',variant:gift?'cake':'ducks'},now)
    assert.equal(message(s,event,'https://example.invalid').to,peer.phone)
    if(gift)change(s,peer,{op:'open'},now+1000)
   }
   const view=snapshot(s,cast[d])
   assert(view.events.every(e=>e.to===view.me))
   assert(!view.people.some(p=>p.number||p.gift))
   assert.equal(view.moments.length,Math.min(48,d*2))
  }
  assert.equal(s.events.length,172*28+172)
 }
})
test('An unopened gift survives an inbox rollover and stays between its participants',()=>{
 const town=crowd(3),[a,b,c]=town.members
 change(town,a,{op:'gift',to:b.id,variant:'tea',body:'Hello!'},start)
 for(let d=1;d<=81;d++){for(const m of town.members)m.lastSeen=start+d*61*day-1;spontaneous(town,start+d*61*day)}
 const inbox=snapshot(town,b)
 assert.equal(inbox.events.length,80)
 assert.equal(inbox.parcel.variant,'tea')
 assert.equal(inbox.parcel.body,'Hello!')
 assert(!JSON.stringify(snapshot(town,c)).includes('Hello!'))
 change(town,b,{op:'open'})
 assert.equal(snapshot(town,b).parcel,undefined)
})
