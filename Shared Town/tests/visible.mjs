// What people can actually see and press on the map: the person card, a place a
// friend built, and the panel for a visit on a phone. Made-up people only.
import test from 'node:test';import assert from 'node:assert/strict';import {once} from 'node:events'
import {chromium} from 'playwright';import {createTown} from '../server.mjs'
const port=4296,origin='http://127.0.0.1:'+port
const ready=p=>p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:90000})
test('the card, a built place and a visit can be seen and pressed',{timeout:170000},async t=>{
 const server=createTown({demo:true,port});server.listen(port,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});t.after(()=>browser.close())
 for(const phone of [false,true]){
  const p=await browser.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:820}});p.setDefaultTimeout(16000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin);await p.locator('summary').first().click();await p.locator('[data-act=demo][data-id="'+(phone?2:1)+'"]').click();await ready(p)
  const api=async()=>(await p.request.get(origin+'/api')).json(),post=data=>p.request.post(origin+'/api',{headers:{origin},data})
  const map=p.frameLocator('#live'),frame=p.frames().find(f=>f.url().includes('map.html'))
  // A computer opens on the whole town. A phone opens close-up on your own character, with
  // the whole town one tap away and the suggestion under the map still there.
  await p.waitForTimeout(1200)
  if(phone){await map.locator('#back').waitFor();assert.equal(await p.locator('#nearby.hasPerson').count(),0,'opening on yourself hides nothing under the map');await map.locator('#back').click();await p.waitForTimeout(900)}
  assert.equal(await map.locator('#back').isVisible(),false,'no “← Town” while already looking at the whole town')
  // 1. Someone's card: fully faded in, and every button on it really pressable.
  const s=await api(),other=s.people.find(x=>x.id!==s.me&&x.name)
  await frame.evaluate(id=>followKey(id),other.id);await map.locator('#card .htActions').waitFor();await p.waitForTimeout(1500)
  const seen=await frame.evaluate(()=>{const c=document.querySelector('#card'),r=c.getBoundingClientRect(),stage=document.querySelector('#stage').getBoundingClientRect()
   const press=[...c.querySelectorAll('.htActions button,#viewProfile:not([hidden]),#close')].map(b=>{b.scrollIntoView({block:'nearest'});const q=b.getBoundingClientRect(),hit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return {name:b.textContent.trim()||b.id,ok:!!hit&&(hit===b||b.contains(hit))&&q.top>=stage.top-1&&q.bottom<=stage.bottom+1}})
   return {opacity:+getComputedStyle(c).opacity,inside:r.top>=stage.top-1&&r.bottom<=stage.bottom+1,press}})
  assert.equal(seen.opacity,1,'the card has finished fading in');assert(seen.inside,'the card fits the map')
  assert(seen.press.length>=3);assert.deepEqual(seen.press.filter(b=>!b.ok),[],'every button on the card can be pressed')
  await map.locator('#close').click()
  // 2. A place a friend builds stands on its plot, and still does after a reload.
  const town=await api(),name='Kite Shed '+(phone?'phone':'desk')
  const made=await post({op:'place',plot:town.plots[phone?1:0],name,about:'We mend kites on Sundays.',style:{shape:'shop',roof:'#b5483a',paint:'#f1e2c0'},action:'Dance'});assert(made.ok(),await made.text())
  for(const again of [false,true]){
   if(again){await p.reload();await ready(p)}
   const id=(await api()).places.find(v=>v.name===name).id
   await p.waitForFunction(id=>{const w=document.querySelector('#live').contentWindow;return w.placeDrawn?.(id)},id,{timeout:30000})
  }
  // 3. Opening it shows its panel and buttons without hunting below a long list.
  const id=(await api()).places.find(v=>v.name===name).id
  await p.evaluate(id=>act('venue',id),id)
  const remove=p.locator('#scene').getByRole('button',{name:'Remove place'});await remove.waitFor();await p.waitForTimeout(900)
  const box=await remove.boundingBox(),live=await p.locator('#live').boundingBox(),scene=await p.locator('#scene').boundingBox()
  assert.equal(await map.locator('#quickTrip').isVisible(),false,'Explore steps aside while a visit is open')
  if(phone)assert(scene.y-(live.y+live.height)<40&&live.height<700,'the visit panel sits right under the map, not under Explore ('+Math.round(live.height)+'px frame)')
  await remove.scrollIntoViewIfNeeded();assert(box.height>20)
  assert.equal(await map.locator('#quickTrip.open').count(),0,'Explore starts folded')
  if(phone){
   await p.locator('#scene').getByRole('button',{name:'Done'}).click();await p.frames().find(f=>f.url().includes('map.html')).evaluate(()=>goHome())
   const fold=map.locator('#quickTrip .exploreFold');await fold.click();assert(await map.locator('#quickTrip button[data-area]').first().isVisible())
  }
  assert.deepEqual(errors,[]);await p.close()
 }
})
