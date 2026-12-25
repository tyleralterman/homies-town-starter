import {test} from 'node:test'
import assert from 'node:assert/strict'
import {change,snapshot,newTown,earlierDesigns,style} from '../town.mjs'
const save=(s,m,edit,now)=>{const profile=structuredClone(m.profile);edit(profile);change(s,m,{op:'profile',profile},now)}
test('Earlier houses and avatars are kept apart and switching back loses nothing',()=>{
 const s=newTown(true),[a,b]=s.members
 const first=structuredClone(a.profile)
 save(s,a,p=>{p.style.shape='castle';p.house='Keep'},10)
 save(s,a,p=>{p.style.look=20},20)
 let e=earlierDesigns(a)
 assert.equal(e.house.length,1);assert.equal(e.avatar.length,1)
 assert.equal(e.house[0].house,first.house);assert.equal(e.house[0].style.shape,first.style.shape)
 assert(!('look' in e.house[0].style)&&!('shape' in e.avatar[0].style))
 // Back to the first house: the castle takes its place in the list.
 save(s,a,p=>{Object.assign(p.style,e.house[0].style);p.house=e.house[0].house},30)
 e=earlierDesigns(a)
 assert.deepEqual(e.house.map(x=>[x.house,x.style.shape]),[['Keep','castle']])
 assert.deepEqual(a.profile.style,style({...first.style,look:20}))
 // Neighbours and the member's own page data never carry the list.
 for(const m of [a,b])assert(!JSON.stringify(snapshot(s,m)).includes('"earlier"'))
})
test('Unrelated edits add nothing, tailoring survives, old saves work and the list is bounded',()=>{
 const s=newTown(true),m=s.members[0]
 save(s,m,p=>{p.bio='Hello'})
 assert.equal(m.earlier,undefined)
 for(const k of ['structure','sculpt','houseArt'])delete m.profile.style[k]
 save(s,m,p=>{p.news='Older save, same look'})
 assert.equal(m.earlier,undefined)
 save(s,m,p=>{p.style.cloth={look:p.style.look,cut:'Coat',accent:'#123456'}})
 save(s,m,p=>{p.style.look=11})
 assert.equal(earlierDesigns(m).avatar[0].style.cloth.cut,'Coat')
 for(let i=0;i<60;i++)save(s,m,p=>{p.style.paint='#0000'+String(i+10)})
 assert.equal(earlierDesigns(m).house.length,40)
})
test('A newcomer’s first save is not an earlier design',()=>{
 const s=newTown(true),m=s.members[0]
 m.profile.name=''
 save(s,m,p=>{p.name='New';p.style.shape='castle'})
 assert.deepEqual(earlierDesigns(m),{house:[],avatar:[]})
})
