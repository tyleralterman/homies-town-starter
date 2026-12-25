import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createTown} from '../server.mjs'
import {keeper} from '../behaviors.mjs'
import {phoneDemo} from '../town.mjs'
test('the server sends behaviours to finished members only',{timeout:20000},async()=>{
 const port=4391,k=keeper(),town=createTown({demo:true,port,behaviors:k}).listen(port,'127.0.0.1');await once(town,'listening')
 const url='http://127.0.0.1:'+port,post=(b,cookie='')=>fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json',Origin:url,Cookie:cookie},body:JSON.stringify(b)})
 try{
  const r=await post({op:'login',phone:phoneDemo(0),code:'123456'}),cookie=r.headers.get('set-cookie').split(';')[0],v=await r.json()
  assert.ok(v.people.length>1);assert.ok(!JSON.stringify(v).includes('behaviors'),'looking around')
  assert.ok(!JSON.stringify(await (await fetch(url+'/api')).json()).includes('behaviors'))
  const done=await (await post({op:'profile',profile:{name:'Robin',tags:['Tango','Perfumery']}},cookie)).json()
  const juniper=done.people.find(p=>p.name==='Juniper Fox'),me=done.people.find(p=>p.name==='Robin')
  assert.ok(Array.isArray(juniper.behaviors.custom));assert.ok(me.behaviors.custom.some(c=>c.caption==='Dancing tango'))
 }finally{town.close();town.closeAllConnections?.();k.close()}
})
