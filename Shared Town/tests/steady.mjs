// Nobody's activity may flicker. Follows every avatar on every animation frame and
// fails if what their card says goes there and back (A, B, A) within 0.4 s three
// times: that is what a viewer sees as flicker. Made-up town, phone size.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const port=Number(process.env.STEADY_PORT||4291),origin='http://127.0.0.1:'+port,seconds=Number(process.env.STEADY_SECONDS||45)
// Runs inside the map. Kept as text so the same check can be used on any town.
export const watchForFlicker=`secs=>new Promise(done=>{
 const last=new Map(),flips=new Map(),seen=new Set(),end=performance.now()+secs*1000;let frames=0
 const step=()=>{
  const now=performance.now();frames++
  for(const [id,l] of window.nowDoing()){
   seen.add(l.replace('+',''))
   const h=last.get(id)||{cur:l,prev:null,at:now}
   if(l!==h.cur){
    if(h.prev===l&&now-h.at<400){const f=flips.get(id)||{n:0,lines:new Set()};f.n++;f.lines.add(l);f.lines.add(h.cur);flips.set(id,f)}
    h.prev=h.cur;h.cur=l;h.at=now
   }
   last.set(id,h)
  }
  now<end?requestAnimationFrame(step):done({frames,people:last.size,seen:[...seen],flickering:[...flips].filter(([,f])=>f.n>=3).map(([,f])=>({flips:f.n,between:[...f.lines]}))})
 }
 requestAnimationFrame(step)
})`
test('No avatar\'s activity flickers back and forth',async t=>{
 const server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(origin)
 await page.locator('summary').first().click()
 await page.locator('[data-act=demo][data-id="1"]').click()
 await page.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:90000})
 const map=page.frames().find(f=>f.url().includes('map.html'))
 await page.waitForTimeout(4000)
 const r=await map.evaluate('('+watchForFlicker+')('+seconds+')')
 console.log(r.frames+' frames, '+r.people+' avatars, activities seen: '+r.seen.filter(Boolean).join(', '))
 assert.ok(r.frames>seconds*15,'the map was drawing')
 assert.ok(r.people>3,'there were avatars to watch')
 assert.deepEqual(r.flickering,[])
})
