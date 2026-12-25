import test from 'node:test'
import assert from 'node:assert/strict'
import {change,newTown,style} from '../town.mjs'
import motion from '../motion.json' with {type:'json'}
test('Only registered travel choices stick, with no changes to the second resident',()=>{
 const s=newTown(true),[owner,other]=s.members
 const prev=structuredClone(other)
 for(const travelForm of Object.keys(motion)){
  change(s,owner,{op:'profile',profile:{...owner.profile,style:{...owner.profile.style,travelForm}}})
  assert.equal(owner.profile.style.travelForm,travelForm)
 }
 for(const travelForm of ['constructor','unregistered',{},null,undefined])assert.equal(style({travelForm}).travelForm,'walk')
 assert.deepEqual(other,prev)
})
