// The Tea's server side, with made-up people: redesign dates, the table's hosts, the songs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {newTown,change,snapshot,phoneDemo} from '../town.mjs'
import {roomWalls} from '../interiors.mjs'
import {teaDesk} from '../tea.mjs'
import {createTown} from '../server.mjs'
import {lookAround} from '../look.mjs'
test('an avatar, a house and a room each have their own date, and nothing else moves them',()=>{
 const s=newTown(true),[a,b]=s.members,seen=()=>{const p=snapshot(s,b).people.find(p=>p.id===a.id);return [p.avatarAt,p.homeAt,p.roomAt]}
 const save=(more,at)=>change(s,a,{op:'profile',profile:{...a.profile,...more}},at),style=a.profile.style
 save({},10);const [x,y]=seen();save({bio:'New words',house:'New name',news:'Hello'},100);assert.deepEqual(seen(),[x,y,0])
 save({style:{...style,shirt:style.shirt==='#3a7c44'?'#b33540':'#3a7c44'}},200);assert.deepEqual(seen(),[200,y,0])
 save({style:{...a.profile.style,roof:a.profile.style.roof==='#3a7c44'?'#b33540':'#3a7c44'}},300);assert.deepEqual(seen(),[200,300,0])
 change(s,a,{op:'room',room:{wall:roomWalls[1]}},400);change(s,a,{op:'room',room:{wall:roomWalls[1]}},500);assert.deepEqual(seen(),[200,300,400])
})
test('someone who has not finished joining, or is only looking around, gets no dates',()=>{
 const s=newTown(true),[a,b]=s.members;a.avatarAt=a.roomAt=5;a.lookAround=true
 const name=b.profile.name;b.profile.name='';assert.doesNotMatch(JSON.stringify(snapshot(s,b).people.filter(p=>p.id!==b.id)),/avatarAt|roomAt/);b.profile.name=name
 assert.doesNotMatch(JSON.stringify(lookAround().view(s,null)),/avatarAt|roomAt|songs|teaHosts/)
})
const id='a'.repeat(24),song={id,title:'Paper Boats',artist:'key-1',seconds:9,date:'2026-12-22',file:'/private/x.m4a'}
test('hosts and singers go out by the id already seen, never a record key, a file or a child',()=>{
 const records=[{sourceKey:'key-1',nature:{part:'tea2'}},{sourceKey:'key-2',nature:{part:'tea1'}},{sourceKey:'key-3',claim:false,nature:{part:'tea3'}}]
 const scenery={records,record:k=>records.find(r=>r.sourceKey===k),holder:()=>'',idOf:k=>'local-'+k.slice(4)}
 const v={people:[{id:'m1',name:'Wren'}],locals:[{id:'local-1',name:'Ann'},{id:'local-3',name:'Kid',fixed:true}]},state={members:[{id:'m1',character:'key-2',profile:{name:'Wren'}}]}
 teaDesk({songs:[song,{...song,artist:'key-3'}]}).dress(v,state,scenery)
 assert.deepEqual(v.teaHosts,['m1','local-1']);assert.deepEqual(v.songs,[{id,title:'Paper Boats',artist:'local-1',choir:false,seconds:9,date:'2026-12-22'}])
 assert.doesNotMatch(JSON.stringify([v.teaHosts,v.songs]),/key-|private/)
 // The route asks the same question: only a grown-up still on the list.
 const off={sourceKey:'key-4',off:true},little={sourceKey:'key-5',original:{features:{little:true}}},all={record:k=>[...records,off,little].find(r=>r.sourceKey===k)},file=(artist,sc=all)=>teaDesk({songs:[{...song,artist}]}).file('/records/'+id+'.m4a',sc)
 assert.equal(file('key-1'),song.file);for(const k of ['key-3','key-4','key-5','nobody'])assert.equal(file(k),undefined);assert.equal(file('key-1',null),undefined)
 const none={people:v.people,locals:[]};teaDesk({songs:[]}).dress(none,{members:[]},null);assert.equal(none.songs,undefined);assert.equal(none.teaHosts,undefined)
})
const onList=d=>({...d,file:k=>d.file(k,{record:()=>({})})})
test('a song plays for a finished member only',async()=>{
 const file=join(mkdtempSync(join(tmpdir(),'tea-')),'x.m4a');writeFileSync(file,'0123456789')
 const spare=createServer().listen(0,'127.0.0.1');await once(spare,'listening');const {port}=spare.address();spare.close();await once(spare,'close')
 const server=createTown({demo:true,port,gossip:onList(teaDesk({songs:[{...song,file}]}))}).listen(port,'127.0.0.1');await once(server,'listening')
 try{
  const at='http://127.0.0.1:'+port,url=at+'/records/'+id+'.m4a',phone=phoneDemo(0),send=(b,cookie='')=>fetch(at+'/api',{method:'POST',headers:{origin:at,cookie,'content-type':'application/json'},body:JSON.stringify(b)})
  assert.equal((await fetch(url)).status,404)
  await send({op:'code',phone});const cookie=(await send({op:'login',phone,code:'123456'})).headers.get('set-cookie').split(';')[0]
  await send({op:'profile',profile:{name:'Puff',tags:['Tea']}},cookie)
  const r=await fetch(url,{headers:{cookie,range:'bytes=2-4'}});assert.equal(r.status,206);assert.equal(await r.text(),'234')
  assert.equal((await fetch(at+'/records/'+'b'.repeat(24)+'.m4a',{headers:{cookie}})).status,404)
 }finally{server.close();server.closeAllConnections?.()}
})
