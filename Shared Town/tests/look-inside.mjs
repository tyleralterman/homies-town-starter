// Going inside a home: the owner decorates it by dragging, a visitor can only look around.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
for(const phone of [true,false])test((phone?'Phone':'Desktop')+': look inside, decorate, visit someone',async t=>{
 const port=4310+ +phone,home='http://127.0.0.1:'+port,server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});t.after(()=>browser.close())
 const errors=[],enter=async number=>{
  const c=await browser.newContext({...(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:820}}),reducedMotion:'reduce'}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
  assert.equal((await p.request.post(home+'/api',{headers:{Origin:home},data:{op:'login',phone:number,code:'123456'}})).status(),200)
  await p.goto(home);await p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:90000})
  const state=await (await p.request.get(home+'/api')).json()
  return {p,cdp:await c.newCDPSession(p),w:p.frameLocator('#live'),state,open:id=>p.evaluate(id=>document.querySelector('#live').contentWindow.exploreDoor(id),id),
   room:async()=>(await (await p.request.get(home+'/api')).json()).people.find(q=>q.id===state.me).room}
 }
 const a=await enter('+12025550101'),{p,w}=a,me=a.state.me,tools=w.locator('#homeTools'),press=name=>w.getByRole('button',{name,exact:true}).click()
 // A finger on the phone, a mouse on the computer.
 const slide=async(from,to)=>{
  const steps=Array.from({length:13},(_,i)=>({x:from.x+(to.x-from.x)*i/12,y:from.y+(to.y-from.y)*i/12}))
  if(phone){await a.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});for(const s of steps){await a.cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[s]});await p.waitForTimeout(16)}await a.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await p.mouse.move(from.x,from.y);await p.mouse.down();for(const s of steps)await p.mouse.move(s.x,s.y);await p.mouse.up()}
  await p.waitForTimeout(350)
 }
 const middle=async l=>{const r=await l.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}},tile=name=>w.locator('#homeTray .tile').filter({hasText:new RegExp('^'+name+'$')})
 const inRoom=async(u,v)=>{const r=await w.locator('#art').boundingBox();return {x:r.x+r.width*u,y:r.y+r.height*v}}
 await a.open(me);await w.locator('#interior').click();await press('Decorate')
 // Cancel puts everything back, but asks first when there is more than one change to lose.
 await press('Room');await press('Surprise me');await press('Tiles floor');await press('Cancel');await press('Lose changes?')
 assert.equal(await a.room(),undefined)
 // Changing only a colour leaves the furniture following the profile.
 await press('Decorate');await press('Room');await press('Tiles floor');await press('Save');await press('Decorate')
 assert.deepEqual(await a.room(),{floor:'tile'})
 // Start from an empty house, so what follows doesn't depend on who lives here.
 await press('Room');await press('Empty it');await press('Seats')
 const spot=phone?await inRoom(.45,.575):await inRoom(.3,.76),other=phone?await inRoom(.62,.37):await inRoom(.45,.42)
 await slide(await middle(tile('Armchair')),spot);await tools.waitFor()
 await press('Turn')
 // Pick it up again and take it upstairs.
 await slide(spot,other);await press('Paintings')
 await slide(await middle(tile('Sea at sunset')),phone?await inRoom(.4,.29):await inRoom(.3,.4))
 await press('Pets');await tile('Corgi').click();await press('Add another')
 // Dropped back on the shelf, or put away with the button: both leave the room. Undo brings one back.
 await press('Put away');await press('Seats');await tile('Stool').click();await press('Undo')
 await press('Save');await w.getByRole('button',{name:'Decorate'}).waitFor()
 const saved=await a.room();assert.deepEqual(saved.things.map(v=>v[0]),['armchair','artSea','corgi']);assert.equal(saved.floor,'tile')
 assert.equal(saved.things[0][1],1,'the armchair is upstairs');assert.equal(saved.things[0][4],1,'and turned')
 // Dragging something back onto the shelf puts it away.
 await press('Decorate');await slide(other,await middle(w.locator('#homeTray')));await press('Save');await w.getByRole('button',{name:'Decorate'}).waitFor()
 const left=await a.room();assert.deepEqual(left.things.map(v=>v[0]),['artSea','corgi'])
 await w.getByRole('button',{name:'← Outside'}).click();await w.locator('#interior').waitFor()
 // Someone else sees the same room and has nothing to change.
 const b=await enter('+12025550102');assert.notEqual(b.state.me,me)
 assert.deepEqual(b.state.people.find(q=>q.id===me).room,left)
 await b.open(me);await b.p.locator('#scene').getByRole('button',{name:'Look inside'}).click()
 await b.w.locator('#homeBar b').waitFor();assert.equal(await b.w.getByRole('button',{name:'Decorate'}).count(),0);assert.equal(await b.w.locator('#homeTray').isVisible(),false)
 assert.equal(await b.p.locator('#scene').evaluate(e=>e.childElementCount),0)
 // The town changing around them doesn't throw them out. A home saved the older way still opens.
 assert.equal((await p.request.post(home+'/api',{headers:{Origin:home},data:{op:'room',room:{floor:'stone',pieces:{a:'piano',b:'none'}}}})).status(),200)
 await b.p.waitForTimeout(1500);assert.equal(await b.p.evaluate(()=>document.querySelector('#live').contentWindow.homeOpen()),me)
 await b.p.keyboard.press('Escape');await b.w.getByRole('button',{name:'← Outside'}).click().catch(()=>{})
 assert.equal(await b.p.evaluate(()=>document.querySelector('#live').contentWindow.homeOpen()),'')
 assert.deepEqual(errors,[])
})
