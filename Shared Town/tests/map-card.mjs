// Tapping someone on the map: the small card, the one full profile, and the way back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
import {style} from '../town.mjs'
const port=4266,origin='http://127.0.0.1:'+port
// Made-up people who haven't joined, added on the way to the page.
const locals=[
 {name:'Madeup Wren',bio:'Runs a tiny tea stall and collects old maps. Always up for a walk.',work:['Host'],know:'Met at a kind of potluck.',qualities:['kind','patient'],tags:['Tea','Dance','Maps','Kites','Ferns']},
 {name:'Madeup Sage',work:['Writer','Baker'],tags:[]},
 {name:'Madeup Lark Bartholomew-Featherstonehaugh',bio:'Restores old wooden boats, runs a choir for beginners and '+'keeps notes on every bird she has ever met '.repeat(3)+'.',tags:['Tea','Dance','Restoring wooden boats','Kites','Ferns']}
].map((p,i)=>({id:'local-'+i,house:'',offers:[],work:[],...p,style:style({look:i+3}),plot:60+i,local:true}))
const long='<button class="residentName">Madeup Lark Bartholomew-Featherstonehaugh</button>'
const crowd='<p>Cheering for '+Array(4).fill(long).join(', ')+' · Town Green</p><p class="company"><span>Dancing with</span> '+Array(3).fill(long).join(', ')+' <button class="morePeople">+4</button></p><p><button class="residentName">Visit home</button></p>'
const floors=[3,2,1].map(n=>'<small>Floor '+n+' · Reading room</small><p>'+long+' · Reading · the town almanac</p>').join('')
for(const phone of [true,false])test((phone?'Phone':'Desktop')+': the card and the full profile',async t=>{
 const server=createTown({demo:true,port:port+ +phone}),home=origin.slice(0,-4)+(port+ +phone)
 server.listen(port+ +phone,'127.0.0.1');await once(server,'listening');t.after(()=>server.close())
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});t.after(()=>browser.close())
 const p=await browser.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:820}}),errors=[]
 // What people do follows the town's own clock, so where someone is depends on when you look.
 // The town can be hurried along to a moment worth checking, then paused there.
 await p.addInitScript(()=>{
  const frame=window.requestAnimationFrame.bind(window);let ahead=0,seen=0
  window.requestAnimationFrame=run=>frame(now=>{if(now!==seen){seen=now;if(window.hurry)ahead+=350}run(now+ahead)})
 })
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
 const shot=async n=>{if(process.env.SHOTS){await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOTS+'/'+(phone?'phone':'desktop')+'-'+n+'.png'})}}
 const post=async data=>assert.equal((await p.request.post(home+'/api',{headers:{Origin:home},data})).status(),200)
 await post({op:'login',phone:'+12025550101',code:'123456'})
 await p.route('**/api',async r=>{const q=await r.fetch(),v=await q.json();if(v.me)Object.assign(v,{locals,localsRev:'x'});await r.fulfill({response:q,json:v})})
 await p.goto(home)
 await p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:90000})
 assert.equal(await p.evaluate(()=>typeof window.sharedInterests),'function','matches the way Who to meet does')
 const w=p.frameLocator('#live'),follow=async id=>{await p.evaluate(id=>document.querySelector('#live').contentWindow.followKey(id),id);await w.locator('#viewProfile').waitFor()}
 const {me:self,people}=await (await p.request.get(home+'/api')).json(),pip=people.find(x=>x.name==='Pip Finch').id
 const town=()=>p.frames().find(f=>f.url().includes('/map.html'))
 // Hurry until this person (or, with no one named, anyone else) is indoors or out, and stop the clock there.
 const until=async(where,id='')=>{
  await town().evaluate(()=>{const b=document.querySelector('#pause');if(b.textContent==='Play')b.click();window.hurry=true})
  const key=await (await town().waitForFunction(([where,id,self])=>{
   const who=castStates().find(c=>(!id||c.k===id)&&c.k!==self&&c.action&&c.room===(where==='indoors'))
   if(who){window.hurry=false;document.querySelector('#pause').click();return who.k}
  },[where,id,self],{timeout:110000})).jsonValue()
  assert.equal(await w.locator('#pause').innerText(),'Play','the town is paused');return key
 }
 // Every part named is on the map and inside the card, and nothing in the card is cut in half.
 const look=(parts,stand='')=>w.locator('#card').evaluate((card,[parts,stand])=>{
  const body=document.querySelector('#body'),was=body.innerHTML;if(stand)body.innerHTML=stand
  const box=e=>e.getBoundingClientRect(),c=box(card),s=box(document.querySelector('#stage'))
  const missing=parts.filter(q=>{const e=card.querySelector(q),r=e&&box(e);return !r||!r.height||!(r.top>=c.top&&r.bottom<=c.bottom+1&&c.top>=s.top&&c.bottom<=s.bottom&&c.left>=0&&c.right<=innerWidth)})
  const cut=[...card.querySelectorAll('#body,#memberActions,.residentCard')].filter(e=>e.scrollHeight>e.clientHeight+2).map(e=>(e.id||e.className)+' '+e.scrollHeight+'>'+e.clientHeight)
  const size='card '+Math.round(c.height)+' in a map '+Math.round(s.height)+' tall'
  body.innerHTML=was;return {missing,cut,size}
 },[parts,stand])
 for(const [id,name,want] of [['local-0','Madeup Wren',/tiny tea stall[^]*Tea/],['local-1','Madeup Sage',/Writer · Baker/],[pip,'Pip Finch',/Tea/]]){
  await until('out',id)
  await follow(id);await w.locator('#title').getByText(name).waitFor()
  assert.match(await w.locator('#card').innerText(),want)
  assert((await w.locator('#body').innerText()).trim(),'still says what they are doing')
  await shot('card-'+name.split(' ')[1])
  const box=await w.locator('#card').boundingBox(),size=p.viewportSize()
  assert(box.x>=0&&box.x+box.width<=size.width&&box.y+box.height<=size.height-(phone?66:0),'card fits '+JSON.stringify(box))
  const about=await w.locator('#viewProfile').boundingBox()
  assert(about.y+about.height<=box.y+box.height,'its profile button shows without scrolling '+JSON.stringify([about,box]))
  await w.locator('#viewProfile').click()
  await p.locator('.homieHero h1').getByText(name).waitFor()
  assert.equal(await p.locator('#panel[open]').count(),0,'no pop-up')
  if(id!=='local-1')assert.match(await p.locator('.homieHero').innerText(),/in common with you/i)
  await shot('profile-'+name.split(' ')[1])
  if(id==='local-0'){
   assert.equal(await p.getByText('Personality').count(),0)
   await p.getByText('How your host knows Madeup').click()
   assert.equal(await p.getByText('Your host’s take:').innerText(),'Your host’s take: patient','words already in the text above aren’t repeated')
  }
  await p.getByRole('button',{name:'← Back to the map',exact:true}).click()
  await w.locator('#title').getByText(name).waitFor();assert(await w.locator('#card').isVisible(),'back at the same person')
 }
 // Short phones, a phone on its side and a long entry: the name, close button and actions all still show.
 for(const [width,height] of phone?[[320,568],[375,667],[844,390]]:[[1024,640]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(500)
  for(const id of ['local-2',pip]){
   await until('out',id);await follow(id);await p.waitForTimeout(400);await shot(width+'-'+(id===pip?'member':'long'))
   const parts=['#title','#close','#viewProfile',...(id===pip?['#memberActions .htActions']:[])]
   // As they are now, then with as many long names as a crowd on the Green brings.
   for(const [what,stand] of [['now',''],['in a crowd',crowd]]){
    const {missing,cut,size}=await look(parts,stand)
    assert.deepEqual(cut,[],'nothing cut in half '+what+' at '+width+'x'+height+', '+size)
    assert.deepEqual(missing,[],'all shown '+what+' at '+width+'x'+height+', '+size)
   }
  }
 }
 await p.setViewportSize(phone?{width:390,height:844}:{width:1366,height:820});await p.waitForTimeout(400);await until('out',pip);await follow(pip)
 // The phone's own back button does the same.
 await w.locator('#title').click();await p.locator('.homieHero h1').waitFor();await p.goBack()
 await w.locator('#title').getByText('Pip Finch').waitFor()
 // Follow someone who is indoors: the card lists the building. Back outside it is about them again.
 const guest=await until('indoors');await p.evaluate(id=>document.querySelector('#live').contentWindow.followKey(id),guest)
 await w.locator('#card.list').waitFor();await shot('indoors')
 for(const [width,height] of phone?[[390,844],[320,568]]:[[1366,820],[1024,640]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(500)
  // A phone's card scrolls down to the buttons. Beside the map they stay in view.
  for(const stand of ['',floors]){const {missing,size}=await look(['#title','#close',...(phone?[]:['#viewProfile'])],stand);assert.deepEqual(missing,[],'indoors at '+width+'x'+height+', '+size)}
 }
 await p.setViewportSize(phone?{width:390,height:844}:{width:1366,height:820})
 await until('out',guest);await w.locator('#card.person').waitFor();await shot('outside-again')
 assert.equal(await w.locator('#card .residentCard').count(),1,'outside again, the card still says who they are')
 assert.equal(await w.locator('#card #title').getAttribute('role'),'button','and their name still opens their profile')
 // From Homies, back still goes to Homies.
 await p.goto(home+'/#contacts');await p.goto(home+'/#person/local-0')
 await p.getByRole('button',{name:'← Homies',exact:true}).waitFor()
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll')
 assert.deepEqual(errors,[])
})
