import test from 'node:test'
import assert from 'node:assert/strict'
import {newTown,enrol,change,snapshot,spontaneous} from '../town.mjs'
import {together,lines} from '../adventures.mjs'
const day=86400000,start=Date.UTC(2026,0,1)
function town(...people){
 const s=newTown(false)
 return [s,...people.map(([name,tags,more],i)=>{const m=enrol(s,'made-up-'+i);change(s,m,{op:'profile',profile:{name,tags,style:{look:i},...more}},start);return m})]
}
const life=(s,m)=>snapshot(s,m).events.filter(e=>e.type==='life')
test('Avatars get up to something only over an interest both people list, and both hear of it',()=>{
 const [s,a,b,c]=town(['Ash',['Fiction']],['Bo',['Fiction']],['Cy',['Horses']])
 spontaneous(s,start+day)
 const [mine]=life(s,a),[theirs]=life(s,b)
 assert.equal(mine.other,b.id);assert.equal(theirs.other,a.id);assert.equal(mine.body,theirs.body)
 assert.equal(life(s,c).length,0,'nothing in common, nothing sent')
})
test('They never pile up unread, and leave a few days between',()=>{
 const [s,a]=town(['Ash',['Fiction','Dance','Film']],['Bo',['Fiction','Dance','Film']])
 for(let d=1;d<30;d++)spontaneous(s,start+d*day)
 assert.equal(life(s,a).length,1)
 a.lastSeen=start+30*day;spontaneous(s,start+30*day)
 assert.equal(life(s,a).length,2)
 a.lastSeen=start+31*day;spontaneous(s,start+31*day)
 assert.equal(life(s,a).length,2)
 assert.equal(new Set(life(s,a).map(e=>e.body)).size,2,'not the same line twice')
})
test('What an avatar did alone stays saved, out of the Inbox and off the red dot',()=>{
 const [s,a]=town(['Ash',['Tea']])
 s.events.push({id:'old',to:a.id,from:a.id,type:'life',body:'stopped for tea',at:start+day})
 assert.equal(snapshot(s,a).events.length,0);assert.equal(s.events.length,1)
})
test('Blocks count both ways, before and after, and someone who left never holds up the next one',()=>{
 for(const flip of [0,1]){
  const [s,a,b]=town(['Ash',['Fiction']],['Bo',['Fiction']]),[x,y]=flip?[b,a]:[a,b]
  change(s,x,{op:'block',to:y.id,on:true},start)
  spontaneous(s,start+day);assert.equal(s.events.length,0)
 }
 const [s,a,b,c]=town(['Ash',['Fiction']],['Bo',['Fiction']],['Cy',['Fiction']])
 spontaneous(s,start+day,Math.random,new Set([c.id]));assert.equal(life(s,a)[0].other,b.id)
 change(s,b,{op:'block',to:a.id,on:true},start+day)
 assert.equal(life(s,a).length,0);assert.equal(life(s,b).length,0)
 spontaneous(s,start+5*day);assert.equal(life(s,a)[0].other,c.id)
})
test('Closed subjects and people who chose plain activities are left out',()=>{
 for(const t of ['Dating','Prayer','Sobriety','Investing','Music therapy','Single'])assert.deepEqual(together({tags:[t]},{tags:[t]}),[],t)
 assert.deepEqual(together({tags:['Music'],plainActivities:true},{tags:['Music']}),[])
 const [s]=town(['Ash',['Music'],{plainActivities:true}],['Bo',['Music']])
 spontaneous(s,start+day);assert.equal(s.events.length,0)
 for(const l of lines)assert(l.length<48&&!/each other|together|love|kiss|\.$/i.test(l),l)
})
