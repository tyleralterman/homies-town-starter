// Someone who closes the page halfway through a big picture must not leave its file open.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {connect} from 'node:net'
import {readdirSync} from 'node:fs'
import {createTown} from '../server.mjs'
test('dropped downloads close their files, and finished ones arrive whole',async()=>{
 const town=createTown({demo:true,port:14788});town.listen(14788,'127.0.0.1');await once(town,'listening')
 const open=()=>readdirSync('/dev/fd').length,host={host:'127.0.0.1:14788'}
 const drop=()=>new Promise(done=>{const s=connect(14788,'127.0.0.1',()=>s.write('GET /terrain/bg0.webp HTTP/1.1\r\nHost: 127.0.0.1:14788\r\n\r\n'));s.once('data',()=>{s.destroy();done()});s.on('error',done)})
 try{
  const before=open();for(let i=0;i<40;i++)await drop()
  for(let i=0;i<40&&open()>before+3;i++)await new Promise(r=>setTimeout(r,50))
  assert.ok(open()<=before+3,'files left open: '+(open()-before))
  const r=await fetch('http://127.0.0.1:14788/terrain/bg0.webp',{headers:host});assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>1e6)
 }finally{town.closeAllConnections();town.close()}
})
