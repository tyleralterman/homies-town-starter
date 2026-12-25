// Typing your own interest must never add it before you ask. Types one key at a
// time: filling a field in one go hides a page that acts on every letter.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createTown} from '../server.mjs'
const port=4263,origin='http://127.0.0.1:'+port
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
const picked=p=>p.locator('.passions').evaluate(root=>[...root.querySelectorAll('.selectedPassion')].map(c=>c.firstChild.textContent))
const details=p=>p.locator('.specifics .chip[aria-pressed=true]').allTextContents()
const saved=async p=>{const v=await (await p.request.get(origin+'/api')).json();return v.people.find(x=>x.id===v.me).passions}
const pause=p=>p.waitForTimeout(60)
async function typing(p,first){
 const other=p.getByLabel('Another passion'),detail=p.getByLabel('Add a detail')
 const quiet=async(field,text,before)=>{assert.equal(await field.inputValue(),text);assert.deepEqual(await picked(p),before)}
 // Letters, spaces and commas stay in the field, and nothing is added.
 await btn(p,'＋ Other').click()
 await other.pressSequentially('Bird watching, slowly',{delay:15});await pause(p)
 await quiet(other,'Bird watching, slowly',[])
 // Touching elsewhere or correcting a letter does not add it either.
 await p.locator('.passionIntro').click();await other.evaluate(e=>{e.focus();e.setSelectionRange(99,99)});await other.press('Backspace');await pause(p)
 await quiet(other,'Bird watching, slowl',[])
 // Enter adds the whole thing once.
 await other.fill('');await other.pressSequentially(first,{delay:15});await other.press('Enter');await pause(p)
 assert.deepEqual(await picked(p),[first])
 // Details work the same way, by Enter, Add, and Done.
 await detail.pressSequentially('Wild bees',{delay:15});await pause(p)
 assert.equal(await detail.inputValue(),'Wild bees');assert.deepEqual(await details(p),[])
 await detail.press('Enter');await detail.pressSequentially('Honey',{delay:15});await btn(p,'Add').click()
 await detail.pressSequentially('Hives',{delay:15});await btn(p,'Done').click();await pause(p)
 // Keyboards that build words in steps: predictive text, Japanese, accents.
 await btn(p,'＋ Other').click();await other.focus()
 const keys=await p.context().newCDPSession(p)
 for(const text of ['し','しょ','しょど','しょどう'])await keys.send('Input.imeSetComposition',{text,selectionStart:text.length,selectionEnd:text.length})
 await pause(p);await quiet(other,'しょどう',[first])
 // Enter that only accepts the keyboard's word. Safari reports it as key 229.
 for(const how of [{isComposing:true},{keyCode:229}])await other.evaluate((e,how)=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,...how})),how)
 await pause(p);await quiet(other,'しょどう',[first])
 await keys.send('Input.insertText',{text:'書道'});await pause(p)
 await quiet(other,'書道',[first])
 // A whole word from the suggestion bar or paste waits for Add too.
 await other.fill('');await keys.send('Input.insertText',{text:'Calligraphy'});await pause(p)
 await quiet(other,'Calligraphy',[first])
 await btn(p,'Add').click();await btn(p,'Done').click()
 assert.deepEqual(await picked(p),['Calligraphy',first].sort())
}
for(const [where,view] of [['a phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],['a computer',{viewport:{width:1366,height:820}}]])test('Own interests on '+where+', joining and editing',async t=>{
 const server=createTown({demo:true,port})
 server.listen(port,'127.0.0.1');await once(server,'listening')
 t.after(()=>{server.closeAllConnections();server.close()})
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}),errors=[]
 t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
 const p=await browser.newPage(view);p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000)
 const ready=()=>p.waitForFunction(()=>document.querySelector('#live')?.contentWindow.gameReady,null,{timeout:90000})
 await p.goto(origin)
 await btn(p,'Show demo code').click();await p.getByLabel(/Code for/).fill('123456')
 await p.getByLabel('Display name').fill('Fern')
 await btn(p,'Continue').click();await btn(p,'Continue').click()
 await typing(p,'Beekeeping')
 // What was added survives a reload. Finish keeps a word still in the field.
 await p.reload();await p.locator('.passionGrid').waitFor()
 assert.deepEqual(await picked(p),['Beekeeping','Calligraphy'])
 await btn(p,'＋ Other').click();await p.getByLabel('Another passion').pressSequentially('Kites',{delay:15})
 await btn(p,'Finish').click();await ready()
 const joined=await saved(p)
 assert.deepEqual(joined.map(x=>x.name).sort(),['Beekeeping','Calligraphy','Kites'])
 assert.deepEqual(joined.find(x=>x.name==='Beekeeping').details,['Wild bees','Honey','Hives'])
 // The same editor inside the profile.
 await p.reload();await ready();await p.waitForTimeout(800)
 await p.locator('[data-act=account]').click();await btn(p.locator('#screen'),'Edit interests').click()
 for(const name of ['Beekeeping','Calligraphy','Kites'])await btn(p,'Remove '+name).click()
 await typing(p,'Falconry')
 await btn(p,'Save changes').click();await p.locator('#panel').waitFor({state:'hidden'})
 assert.deepEqual((await saved(p)).map(x=>x.name).sort(),['Calligraphy','Falconry'])
})
