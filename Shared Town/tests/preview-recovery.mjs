// npm run build && node --test tests/preview-recovery.mjs   ENGINE=webkit runs it in Safari's engine.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium,webkit} from 'playwright'
import sharp from 'sharp'
import {createTown} from '../server.mjs'
import {phoneDemo} from '../town.mjs'
const safari=process.env.ENGINE==='webkit',port=safari?14711:14710,origin='http://127.0.0.1:'+port
let server,browser
test.before(async()=>{
 server=createTown({demo:true,port});server.listen(port,'127.0.0.1');await once(server,'listening')
 browser=await(safari?webkit.launch({executablePath:process.env.WEBKIT_PATH}):chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']}))
})
test.after(async()=>{await browser?.close();server?.close()})
async function open(t,{prepare,reducedMotion}={}){
 const c=await browser.newContext({viewport:{width:402,height:714},isMobile:true,hasTouch:true,reducedMotion}),p=await c.newPage()
 t.after(()=>c.close());p.setDefaultTimeout(15000)
 await c.request.post(origin+'/api',{headers:{origin},data:{op:'login',phone:phoneDemo(1),code:'123456'}})
 // The town map is a separate drawing and is slow without a graphics card.
 await p.route('**/map.html',r=>r.fulfill({contentType:'text/html',body:'<main></main><div id="tools"></div>'}))
 await prepare?.(p);await p.goto(origin)
 return p
}
const edit=async(p,what)=>{await p.waitForFunction(()=>typeof me==='object'&&me);await p.evaluate(what=>act('edit',what),what)}
const shown=async p=>{
 const s=await sharp(await sharp(await p.locator('#art').screenshot()).extract({left:40,top:10,width:200,height:80}).toBuffer()).stats()
 return s.channels[0].stdev>8
}
const appears=async(p,ms=6000)=>{for(const end=Date.now()+ms;Date.now()<end;await p.waitForTimeout(150))if(await shown(p).catch(()=>false))return true;return false}
for(const what of ['avatar','house']){
 test(what+' preview returns after the phone drops its graphics',async t=>{
  const p=await open(t);await edit(p,what);assert(await appears(p))
  await p.evaluate(()=>document.querySelector('#art').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await p.waitForTimeout(200);assert(await appears(p),'stayed empty')
 })
 test(what+' preview survives a failed download',async t=>{
  let n=0
  const p=await open(t,{prepare:p=>p.route('**/studio.js',r=>n++?r.continue():r.abort())})
  await edit(p,what);assert(await appears(p),'stayed empty')
 })
}
test('With no graphics at all it says so, and Try again works',async t=>{
 const p=await open(t,{prepare:p=>p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;window.noGraphics=true;HTMLCanvasElement.prototype.getContext=function(k,...a){return window.noGraphics&&/webgl/.test(k)?null:get.call(this,k,...a)}})})
 await edit(p,'avatar');await p.getByText('The preview didn’t load.').waitFor()
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS})
 await p.evaluate(()=>{window.noGraphics=false})
 await p.getByRole('button',{name:'Try again',exact:true}).click();assert(await appears(p))
 assert.equal(await p.locator('.studioTrouble').count(),0)
})
test('With reduced motion the still preview returns too',async t=>{
 const p=await open(t,{reducedMotion:'reduce'});await edit(p,'avatar');assert(await appears(p))
 await p.evaluate(()=>document.querySelector('#art').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
 await p.waitForTimeout(200);assert(await appears(p),'stayed empty')
})
