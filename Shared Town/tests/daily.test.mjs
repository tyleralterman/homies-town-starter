import {test} from 'node:test'
import assert from 'node:assert/strict'
import {daily} from '../daily.mjs'
test('A spent day is announced to everyone at once, a little early, and never the moment it happens',()=>{
 let t=0;const room=daily(200,{now:()=>t,early:()=>20})
 for(let i=0;i<180;i++)room.take()
 assert.equal(room.over,false,'not in the same moment, or the last person counted would show');t+=120000;assert.equal(room.over,true)
 for(let i=0;i<20;i++)room.take();assert.throws(()=>room.take(),e=>e.status===429)
 t+=86400000;assert.equal(room.over,false);room.take()
 // The day's amount of warning is always inside the promised share.
 for(let i=0;i<50;i++){let u=0;const r=daily(100,{now:()=>u});let n=0;while(!r.over){r.take();u+=120000;n++}assert(n>=85&&n<=95,String(n))}
})
