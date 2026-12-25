// The Tea never names a child: not in a story as it happens, not in one this device
// kept from before, not in the catch-up stories, and not in what members did.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const cut=(s,from,to)=>{const a=s.indexOf(from),b=s.indexOf(to,a);assert(a>=0&&b>a,'moved: '+from);return s.slice(a,b+to.length)}
const engine=read('original/engine.js'),adapter=read('original/adapter.js'),app=read('web/app.js')
const day=86400000
const shelf=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}}
// Two ways a record says someone is a child: the owner's mark, and how the original draws them.
const children={marked:{fixed:true},little:{local:true,original:{look:1,features:{little:true},design:{motif:'star',color:'#ffffff'},blueprint:{}}}}
const collaborations=eval('('+cut(engine,'const collaborations=','\n}').replace('const collaborations=','')+')')

test('the engine carries the same rule as the adapter',()=>{
 const f=['function toOriginal(','\n}\n'];assert.equal(cut(engine,...f),cut(adapter,...f))
})
const toOriginal=new Function('justLooking','landscape','natureOf','hillside','roofThemes','stallFor',cut(engine,'function toOriginal(','\n}\n')+';return toOriginal')(
 false,{plots:Array(200).fill({})},()=>({themes:[],romance:true,playful:true,collabs:Object.keys(collaborations)}),new Set(),['craft'],()=>null)
const entry=(id,plot,more)=>toOriginal({id,name:'Name of '+id,plot,...more},plot,new Set())

// The Tea itself, as the engine runs it, with a town of made-up people.
function tea(people,storage){
 const guestKey=new Map(people.map(e=>[e.key,{privateKey:e.key,name:e.name,highlights:!!e.inHighlights}]))
 const make=new Function('collaborations','guestKey','localStorage','villageSeed','teaReplay','returnWorks','document','streetScenes',cut(engine,'const teaCircle=(()=>{','\n})()\n')+';return teaCircle')
 return make(collaborations,guestKey,storage,s=>String(s).length,{stop(){},capture:()=>null,start(){}},[['A kite'],['A clock']],{hidden:false},[])
}
// What counts as gossip. The rest is never told, about anyone.
const gossip=['love','kiss','duck','balloon','opening','begun','built']
const kinds=[...new Set(['love','kiss','duck','balloon','dream','begun','built','home','opening','robot','rocket',...Object.keys(collaborations)])]
test('this test knows every kind of story there is',()=>{
 const icons=eval('('+cut(cut(engine,'const teaCircle=(()=>{','\n})()\n'),'const icons=','}').replace('const icons=','')+')')
 assert.deepEqual([...new Set(['love',...Object.keys(icons),...Object.keys(collaborations)])].sort(),kinds.slice().sort())
})
for(const [how,mark] of Object.entries(children))test('no kind of story is told about a child ('+how+')',()=>{
 const town=[entry('ann',1),entry('bo',2),entry('kid',3,mark)]
 for(const type of kinds){
  for(const ids of [['kid'],['ann','kid'],['kid','ann'],['ann','bo','kid']]){
   const t=tea(town,shelf());t.report(type,ids);assert.deepEqual(t.stories(),[],type+' as it happens, '+ids)
   // Kept on this device from before the rule.
   const old=shelf();old.setItem('homie.teacup.2',JSON.stringify({homes:{},events:[{at:Date.now()-1000,type,ids,finger:'x',detail:0,edition:4,site:null}]}))
   const was=tea(town,old);assert.deepEqual(was.stories(),[],type+' from before, '+ids);assert.equal(was.replay('x'),false,type+' cannot be replayed')
  }
  const t=tea(town,shelf());t.report(type,['ann','bo']);assert.equal(t.stories().length,gossip.includes(type)?1:0,type+' about adults')
  if(gossip.includes(type))assert.match(t.stories()[0].line,/Name of ann/)
 }
})
test('a child is in no catch-up story, on any day of a year',()=>{
 const people=Array.from({length:14},(_,i)=>entry('a'+i,i+1)).concat(entry('kid',50,children.marked),entry('kid2',51,children.little))
 const source=cut(engine,'function seedTea(','\n}\n')+cut(engine,'function teaDays(','\n}\n')
 const start=Date.UTC(2026,11,24,23,30);let told=0
 for(let d=0;d<365;d+=6){
  const storage=shelf(),clock=class extends Date{static now(){return start+d*day}}
  new Function('localStorage','justLooking','shownPeople','collaborations','Date',source+';return seedTea')(storage,false,new Map(),collaborations,clock)(people)
  for(const e of JSON.parse(storage.getItem('homie.teacup.2')).events){told++;assert(!e.ids.some(k=>k.startsWith('kid')),e.type+' on day '+d)}
 }
 assert(told>200,'stories were made: '+told)
})
// What members did, as web/app.js tells it.
const day0=Date.UTC(2026,11,24,23,30)
function news(members,{locals=[],places=[],events=[],songs,concert}={}){
 const find=l=>id=>l.find(p=>p.id===id),clock=class extends Date{static now(){return day0}}
 return new Function('other','by','neighbour','me','data','teaDays','TownUI','Date',cut(app,'function teaNews(){','\n}\n')+';return teaNews')(()=>members.slice(1),find(members),find(locals),members[0],{places,events,songs,concert},30*day,{item:(t,v)=>[v,'🦆','Duck parade']},clock)()
}
const old=day0-20*day
test('a child or someone you blocked is in none of the news',()=>{
 const all={joined:day0-3*day,avatarAt:day0-1e6,homeAt:day0-1e6,roomAt:day0-1e6}
 const kids=[{id:'kid',name:'Kiddo',...children.marked,...all},{id:'kid2',name:'Kiddo Two',...children.little,...all},{id:'no',name:'Kiddo Blocked',blocked:true,...all}]
 const out=news([{id:'me',name:'Me'},...kids],{places:kids.map(k=>({owner:k.id,at:day0-1e6,name:'Fort'})),events:kids.map(k=>({type:'prank',from:k.id,at:day0-1e6,variant:'ducks'})),songs:kids.map(k=>({artist:k.id,title:'La',date:'2026-12-23',id:'s'})),concert:{lead:'kid',start:day0-1e6,title:'La'}})
 assert.deepEqual(out,[])
})
test('redesigns are told once a day, and fitting out a new home is not news',()=>{
 const ann=x=>news([{id:'me',name:'Me'},{id:'ann',name:'Ann',joined:old,house:'Moss House',...x}]).map(n=>[n.act,n.id,n.line])
 const at=day0-36e5
 assert.deepEqual(ann({avatarAt:at}),[['follow','ann','Ann redesigned their avatar.']])
 assert.deepEqual(ann({homeAt:at}),[['teaPlay','home:ann','Ann redesigned their house.']])
 assert.deepEqual(ann({roomAt:at}),[['inside','ann','Ann redecorated inside their home.']])
 assert.deepEqual(ann({avatarAt:at,homeAt:at-1000,roomAt:at-2000}).map(n=>n[2]),['Ann redesigned their avatar and house and redecorated inside.'])
 assert.deepEqual(ann({avatarAt:at,homeAt:at-1000})[0].slice(0,2),['teaPlay','home:ann'])
 assert.equal(ann({avatarAt:at,homeAt:at-1000,roomAt:at-2000})[0][0],'inside')
 assert.equal(ann({avatarAt:at,roomAt:at-3*day}).length,2)
 assert.deepEqual(ann({avatarAt:old+600000,homeAt:old+900000}),[])
 assert.deepEqual(ann({avatarAt:0,news:'I am getting a dog',newsAt:at,dream:'A boat',dreamAt:at}),[])
})
test('only this list is news: places, redesigns, pranks on you, songs and the concert',()=>{
 const out=news([{id:'me',name:'Me'},{id:'ann',name:'Ann',joined:old,house:'Moss House'}],{locals:[{id:'bo',name:'Bo'}],places:[{id:'v',owner:'ann',at:day0-1e6,name:'Kite Shed'}],events:[{id:'e',type:'prank',from:'ann',at:day0-2e6,variant:'ducks'},{id:'g',type:'gift',from:'ann',at:day0-2e6}],songs:[{id:'s',artist:'bo',title:'Paper Boats',date:'2026-12-22'}],concert:{lead:'bo',start:day0-9e6,title:'Tune'}})
 assert.deepEqual(out.map(n=>n.line),['Ann opened Kite Shed.','Ann got you with a duck parade.','Bo is playing “Tune” on the Green.','Bo released a new song, “Paper Boats”.'])
})
