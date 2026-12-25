// Whom Spy picks: often someone who shares an interest, still others too, never a child.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const page=readFileSync(new URL('../web/app.js',import.meta.url),'utf8'),start=page.indexOf('function discover(){'),code=page.slice(start,page.indexOf('\n}\n',start)+2)
const town=people=>{
 const seen=[],w={liveActivity:()=>true,followKey:id=>seen.push(id)}
 const peek=new Function('world','other','data','inCommon','$','toast','let lastFound=[];'+code+';return discover')({contentWindow:w},()=>people.filter(p=>!p.local),{locals:people.filter(p=>p.local)},p=>p.alike?['Tango']:[],()=>({replaceChildren(){}}),()=>{})
 return {seen,peek}
}
test('Spy leans toward shared interests and still surprises',()=>{
 const people=Array.from({length:100},(_,i)=>({id:'p'+i,alike:i<20,local:i%2===0})),{seen,peek}=town(people)
 for(let i=0;i<4000;i++)peek()
 const share=seen.filter(id=>Number(id.slice(1))<20).length/seen.length
 assert(share>.6&&share<.85,'share '+share);assert(new Set(seen).size>95)
 for(let i=1;i<seen.length;i++)assert.notEqual(seen[i],seen[i-1])
})
test('Spy never picks a child, even when nobody else is out',()=>{
 const {seen,peek}=town([{id:'a',alike:true,local:true,fixed:true},{id:'b',alike:true,local:true,original:{features:{little:true}}},{id:'c',local:true}])
 for(let i=0;i<300;i++)peek()
 assert.deepEqual([...new Set(seen)],['c']);const kids=town([{id:'a',local:true,fixed:true}]);kids.peek();assert.deepEqual(kids.seen,[])
})
