// node tests/claude-designs/render.mjs OUT  Renders every design with the town's own fitting-room engine.
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {style} from '../../town.mjs'
const out=process.argv[2],only=process.argv.slice(3),all=JSON.parse(readFileSync(out+'/designs.json'))
const js=readFileSync(new URL('../../dist/studio.js',import.meta.url))
const s=createServer((q,r)=>{r.setHeader('Content-Type',q.url==='/s.js'?'text/javascript':'text/html');r.end(q.url==='/s.js'?js:'<body style="margin:0"><canvas id="art" style="width:480px;height:480px"></canvas><script src="/s.js"></script>')}).listen(0,'127.0.0.1')
await once(s,'listening')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:480,height:480},reducedMotion:'reduce'})
p.on('pageerror',e=>console.log('page error',e.message))
await p.goto('http://127.0.0.1:'+s.address().port);await p.waitForFunction(()=>window.previewStyle)
for(const [name,d] of Object.entries(all)){
 if(only.length&&!only.includes(name))continue
 const full=style({look:9,pattern:'Plain',build:'balanced',...d.patch}),shots=[]
 for(const turn of [.3,1.25]){
  await p.evaluate(([s,m,t])=>new Promise(ok=>{window.previewStyle(s,m,t);requestAnimationFrame(()=>requestAnimationFrame(ok))}),[full,d.mode,turn])
  shots.push(await p.locator('#art').screenshot())
 }
 await sharp({create:{width:960,height:480,channels:3,background:'#fff'}}).composite(shots.map((input,i)=>({input,left:i*480,top:0}))).png().toFile(out+'/'+name+'.png')
}
await b.close();s.close()
