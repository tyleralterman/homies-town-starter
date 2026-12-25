'use strict'
const $=id=>document.getElementById(id),main=$('screen'),topBar=$('top'),dialog=$('panel'),world=$('live')
let art=$('art')
let data,me,people,route='',sound=localStorage.htSound!=='off',ctx,timer,pending=false,studio
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const attr=(a,b)=>a===b?' selected':''
const btn=(key,title,c='',id='')=>'<button type="button" class="'+c+'" data-act="'+key+'" data-id="'+esc(id)+'">'+title+'</button>'
const submit=t=>'<button class="primary">'+t+'</button>'
const header=(name,actions='')=>'<div class="between"><h2>'+name+'</h2>'+actions+'</div>'
const input=(name,label,v='',max=120,attrs='')=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(v)+'" '+attrs+'></label>'
const area=(name,label,v,max=300)=>'<label>'+label+'<textarea name="'+name+'" maxlength="'+max+'">'+esc(v)+'</textarea></label>'
const check=(name,t,on)=>'<label class="check"><input name="'+name+'" type="checkbox" '+(on?'checked':'')+'>'+t+'</label>'
const select=(name,label,list,v)=>'<label>'+label+'<select name="'+name+'">'+list.map(a=>{const [k,t]=Array.isArray(a)?a:[a,a];return '<option value="'+esc(k)+'"'+attr(k,v)+'>'+esc(t)+'</option>'}).join('')+'</select></label>'
// People from the host's town who haven't joined yet. Only a name, a look and a home.
// Homes are called after their owner unless a member picked a name themselves.
const houseName=p=>!p.local&&p.house||p.name+'’s house'
const waitingPeople=()=>data?.localsRev?data.locals||[]:[]
const neighbour=id=>waitingPeople().find(p=>p.id===id)
const by=id=>people.find(p=>p.id===id),other=()=>people.filter(p=>p!==me)
const portrait=p=>world.contentWindow?.residentPortrait?.(p.id)||''
// Many photos show the whole person, so a small circle looks closer: faceAt is the square around their face.
const nearer=(src,[x,y,s])=>'background:url('+src+') '+(s<1?x/(1-s)*100:0).toFixed(1)+'% '+(s<1?y/(1-s)*100:0).toFixed(1)+'%/'+(100/s).toFixed(1)+'% no-repeat'
const face=p=>p.photo&&p.faceAt?'<span class="face" style="'+esc(nearer(p.photo,p.faceAt))+'"></span>':p.photo?'<img class="face" alt="" src="'+esc(p.photo)+'">':portrait(p)?'<img class="face" alt="" src="'+esc(portrait(p))+'">':'<span class="face" data-face="'+esc(p.id)+'" style="background:'+({Meadow:'#f6d391',Sunset:'#f8b397',Night:'#a7cfdf',Lilac:'#ddc1ef'}[p.theme]||'#ffdaa4')+'">'+esc(p.name.slice(0,1).toUpperCase())+'</span>'
const tags=p=>p.passions?.length?'<div class="passionSummary">'+p.passions.map(r=>'<div>'+tagIcon(r.name)+'<b>'+esc(r.name)+'</b>'+(r.details.length?' · '+r.details.map(esc).join(' · '):'')+'</div>').join('')+'</div>':'<p class="prose dots">'+p.tags.map(t=>'<span>'+tagIcon(t)+esc(t)+'</span>').join(' ')+'</p>'
const tagIcon=t=>'<i class="tagIcon" aria-hidden="true">'+TownUI.icon(t)+' </i>'
function relatedTag(tag){
 const t=normPassion(tag)
 for(const [label,rx] of [
  ['Playful',/^(silly|goofy|whimsical|impish|playful|mischievous|mischievous sense of humou?r)$/],
  ['Dance',/^(dance|dancing|dancer|tango|salsa|butoh|contact improv(isation)?|5rhythms)$/],
  ['Music',/^(music|making music|musician|songwriting|singing|choir)$/],
  ['Film',/^(film|movies|cinema|filmmaking|filmmaker)$/],
  ['Community',/^(community|community building|hosting|gathering|community builder)$/]
 ])if(rx.test(t))return label
 return menuEntry(tag)?.name||detailParent(tag)?.name||tag
}
function sharedTags(group){
 const norm=normPassion
 if(group.length<2||!group.every(p=>p?.tags))return []
 const [first,...rest]=group
 const groups=group.map(passionGroups)
 const specific=new Set(groups.flatMap(list=>list.flatMap(g=>g.details.map(norm))))
 const same=first.tags.filter(t=>rest.every(p=>p.tags.some(k=>norm(t)===norm(k))))
 const broadLabels=groups.map(list=>list.map(g=>relatedTag(g.name)))
 const broad=broadLabels[0].filter(t=>broadLabels.every(list=>list.some(k=>norm(t)===norm(k))))
 const used=new Set(same.map(t=>norm(relatedTag(t))))
 const overlaps=[...new Set([...same,...broad.filter(t=>!used.has(norm(t)))])]
 const implied=new Set(groups.flatMap(list=>list.filter(g=>g.details.some(d=>same.some(t=>norm(t)===norm(d)))).map(g=>norm(g.name))))
 return overlaps.filter(t=>!implied.has(norm(t))||specific.has(norm(t))).sort((a,b)=>Number(specific.has(norm(b)))-Number(specific.has(norm(a))))
}
function common(p,q=me){
 return p&&q&&p.id!==q.id?sharedTags([p,q]):[]
}
function chatAbout(ids){
 const shared=sharedTags(ids.map(by))
 const phrases={books:'favourite books',reading:'favourite books',dance:'dance classes',film:'favourite films',filmmaking:'filmmaking techniques',music:'new music',playful:'practical jokes',silly:'practical jokes',games:'game nights'}
 const topic=shared.find(t=>t.split(/\s+/).length<=3)
 if(!topic)return ''
 const key=topic.toLowerCase()
 return Object.hasOwn(phrases,key)?phrases[key]:topic
}
const momentTitles={meet:'Met on the Green',chat:'Conversation',dance:'Dancing',picnic:'Picnic',tea:'Tea',breath:'Breathwork',yoga:'Yoga',music:'Playing music',study:'Class',walk:'Group walk',hug:'Hug',prank:'Confetti',gift:'Gift delivery'}
function momentTitle(e){
 return e.variant&&['gift','prank'].includes(e.kind)?(e.kind==='gift'?giftInfo(e.variant).name:TownUI.item(e.kind,e.variant)[2])+(e.kind==='gift'?' delivery':''):momentTitles[e.kind]||'Met'
}
function journal(){
 const cards=(data.moments||[]).map(e=>{
  const p=by(e.other)
  if(!p)return ''
  const label=[momentTitle(e),...common(p).slice(0,2).map(withIcon)].join(' · ')
  return '<section class="tile stack tight"><small>'+new Date(e.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</small>'+row(p,label)+(p.talk?'<div class="row">'+reachOut(p)+'</div>':'')+'</section>'
 })
 wrap('<div class="between"><h1>Avatar activity</h1>'+btn('go','Inbox','','inbox')+'</div><p class="muted">What your avatar has been up to around town. Only you can see this.</p>'+(cards.join('')||'<section class="tile stack tight empty"><h3>Nothing here yet</h3><p>When your avatar bumps into a friend’s, you’ll see it here.</p><div class="row">'+btn('meetList','See who to meet','primary')+'</div></section>'),true)
}
// What a card or profile says you share, matched the way “Who to meet” matches people.
const inCommon=p=>!p||p.id===me.id?[]:window.sharedInterests?sharedInterests(me,p):[]
// Until the matching arrives, a line leaves its place marked, so only that place changes.
const later=(p,what,html)=>window.sharedInterests||!me||p.id===me.id?html:'<span style="display:contents" data-'+what+'="'+esc(p.id)+'">'+html+'</span>'
function suggest(p=me){
 return people.filter(q=>q!==p&&q!==me&&!(p===me&&notNow(q))).map(q=>[q,common(q,p)]).filter(a=>a[1].length).sort((a,b)=>b[1].length-a[1].length).slice(0,3)
}
const withIcon=t=>TownUI.icon(t)+' '+t
// A resident as others meet them: their photo or home behind, their avatar in front.
// A small screen has a small map to draw on, so ask for a smaller picture there.
const drawPicture=(k,id,w,h)=>{const draw=world.contentWindow?.[k];return draw?.(id)||draw?.(id,w,h)||''}
const figure=p=>p.figure||(!p.local&&drawPicture('residentFigure',p.id,240,300))||''
const homePic=p=>p.homePic||(!p.local&&drawPicture('residentHome',p.id,300,250))||''
const portraitScene=(p,lazy=' loading="lazy"')=>{
 const body=figure(p),home=homePic(p),img=(c,src)=>src?'<img class="'+c+'" alt="" decoding="async"'+lazy+' src="'+esc(src)+'">':''
 return '<span class="homieScene'+(p.photo?' withPhoto':'')+'" style="--tint:'+(/^#[0-9a-f]{6}$/i.test(p.style?.shirt)?p.style.shirt:'#e0a84f')+'">'+img(p.photo?'shot':'house',p.photo||home)+(body?img('body',body):p.photo?'':face(p))+'</span>'
}
// Their house with their avatar outside, whatever photo they chose. The photo sits beside it.
const homeScene=p=>{
 const w=world.contentWindow
 if(w?.castReady&&townDrawn!==data.version)fillTown(w)
 return portraitScene({...p,photo:''},'')
}
let townDrawn
function fillTown(w){
 townDrawn=data.version;w.setTownEvent?.(data.event);w.setConcert?.(data.concert);w.teaHosts=data.teaHosts;w.townLand=data.land
 return Promise.resolve(w.populateTown(people.concat(data.locals||[]),data.places,me.id)).then(()=>{if(data.songs)w.loadRecords?.({tracks:data.songs,plays:[]},location.origin+'/records/')})
}
// Something worth knowing under a name. "Their house" says nothing new.
const cardLine=(p,why)=>[p.offers?.length?'Good at '+p.offers.slice(0,2).join(' and ').toLowerCase().replace(/\bai\b/g,'AI'):'',p.places?.length?'Lives in '+p.places[0]:''].find(t=>t&&t!==why)||''
// Interests are plain words. Only one you share gets a badge.
function likesLine(p){
 return later(p,'likes',likes(p))
}
function likes(p){
 const [both]=inCommon(p),rest=p.tags.filter(t=>t!==both).slice(0,2)
 return both||rest.length?'<span class="likes">'+(both?'<span class="tag">Both into '+esc(both)+'</span>':'')+(rest.length?'<span>'+rest.map(esc).join(', ')+'</span>':'')+'</span>':''
}
// Shrinks just enough that no part of a name is broken in the middle.
const bigName=p=>'<h1 style="--letters:'+Math.max(...p.name.split(/[\s-]+/).map(w=>w.length))+'">'+esc(p.name)+'</h1>'
const homieCard=(p,why)=>btn(p.local?'homie':'profile',portraitScene(p)+'<span class="homieText"><b>'+esc(p.name)+'</b>'+(why?'<span class="does">'+esc(why)+'</span>':'')+(cardLine(p,why)?'<small>'+esc(cardLine(p,why))+'</small>':'')+likesLine(p)+'</span>','homieCard',p.id)
const row=(p,why='',act='profile')=>btn(act,face(p)+'<span class="grow">'+esc(p.name)+(why||p.tags.length?'<small>'+esc(why||p.tags.slice(0,3).join(' · '))+'</small>':'')+'</span>','person',p.id)
const groupMatches=p=>suggest(p).map(([q,topics])=>row(q,topics.join(' · '))).join('')
// The town's own sounds, the ones the original plays: a soft tick under the pointer, a click,
// a whoosh for moving between pages, a coin for the main button, a flourish for good news.
// Nothing is fetched or played before someone's first tap, and the mute choice is remembered.
let tapped=false,clips=null,clipStep=0,lastClip=0,lastHover=0
const clipsOn=new Set()
async function warmSound(){
 if(clips||!sound)return
 clips={}
 try{ctx??=new AudioContext();const all=await(await fetch('/sounds.json')).json()
  for(const [k,list] of Object.entries(all))clips[k]=await Promise.all(list.map(s=>ctx.decodeAudioData(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)))}catch{}
}
function note(key='confirm'){
 if(!sound||!tapped||!ctx||!clips?.[key]?.length||clipsOn.size>=6)return false
 const now=performance.now()
 if(now-lastClip<51&&key!=='celebrate')return true
 lastClip=now
 try{if(ctx.state==='suspended')ctx.resume()
  const hit=ctx.createBufferSource(),gain=ctx.createGain(),list=clips[key]
  hit.buffer=list[clipStep++%list.length];hit.playbackRate.value=(key==='hover'?.82:1)*2**(([0,2,4,2,0,-3][clipStep%6]+Math.random()*.44)/12)
  gain.gain.value=({hover:.026,confirm:.102,coin:.088,whoosh:.077,celebrate:.14}[key]||.083)*(.87+Math.random()*.12)
  hit.connect(gain).connect(ctx.destination);clipsOn.add(hit);hit.onended=()=>clipsOn.delete(hit);hit.start()}catch{return false}
 return true
}
function ring(win=false,key=win?'celebrate':'confirm'){
 if(!sound||!tapped||note(key))return
 try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()
 for(const [i,f] of (win?[523,659,784,1047]:[480]).entries()){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.06
  o.frequency.value=f;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.032,t);g.gain.exponentialRampToValueAtTime(.0001,t+(win?.26:.09));o.start(t);o.stop(t+.27)
 }}catch{}
}
// Songs and the town's chime ask this before they play.
window.valleySound=()=>sound
function setSound(on){
 sound=on;localStorage.htSound=on?'on':'off'
 if(!on)for(const s of clipsOn)try{s.stop()}catch{}
 else if(tapped)warmSound()
 try{world?.contentWindow?.dispatchEvent(new Event('townsound'))}catch{}
}
// The same ears on the page and on the map inside it.
function wireSound(doc){
 if(!doc||doc.soundWired)return
 doc.soundWired=true
 for(const ev of ['pointerdown','keydown'])doc.addEventListener(ev,()=>{tapped=true;warmSound();if(sound&&ctx?.state==='suspended')ctx.resume()},true)
 for(const ev of ['pointerover','focusin'])doc.addEventListener(ev,e=>{
  const b=e.target.closest?.('button,summary');if(!b||b.contains(e.relatedTarget)||performance.now()-lastHover<170||ctx?.state!=='running')return
  lastHover=performance.now();note('hover')
 })
 if(doc!==document)doc.addEventListener('click',e=>{const b=e.target.closest?.('button,summary');if(b)ring(false,['close','back'].includes(b.id)?'whoosh':'confirm')},true)
}
wireSound(document)
function clearMistake(){
 $('mistake')?.remove()
 for(const e of document.querySelectorAll('[aria-invalid]')){e.removeAttribute('aria-invalid');e.removeAttribute('aria-describedby')}
}
// A note is read in a moment. Once someone moves on to something else it shouldn't sit on top of it.
let noticeAt=0
addEventListener('pointerdown',()=>{if(Date.now()-noticeAt>900&&$('notice')?.textContent){clearTimeout(timer);$('notice').textContent=''}},true)
function toast(text,win=false){
 clearTimeout(timer);$('notice').textContent=text;timer=setTimeout(()=>$('notice').textContent='',Math.max(3300,text.length*80))
 noticeAt=Date.now()
 if(!win)return
 ring(true);confetti()
}
function confetti(host=document.body,origin){
 if(reduced.matches)return
 const bounds=origin?.getBoundingClientRect()
 for(let i=0;i<24;i++){
  const el=document.createElement('i');el.className='spark';el.setAttribute('aria-hidden','true');el.textContent=i%2?'✦':'✿'
  el.style.cssText=(bounds?'left:'+(bounds.x+bounds.width/2)+'px;top:'+(bounds.y+bounds.height/2)+'px;':'left:50%;bottom:110px;')+'color:'+['#d27645','#f0ae32','#2f9585'][i%3]
  host.append(el)
  const angle=i*Math.PI*2/24,distance=55+Math.random()*120
  const x=bounds?Math.cos(angle)*distance:(Math.random()-.5)*360
  const y=bounds?Math.sin(angle)*distance:-70-Math.random()*220
  el.animate([{opacity:1},{opacity:0,transform:'translate('+x+'px,'+y+'px) rotate(100deg)'}],{duration:700+i*18,easing:'ease-out'}).onfinish=()=>el.remove()
 }
}
function error(e){
 // A mistake in one box is explained at that box.
 if(e.field?.isConnected){
  clearMistake()
  e.field.setAttribute('aria-invalid','true')
  e.field.insertAdjacentHTML('afterend','<small class="mistake" id="mistake" role="alert">'+esc(e.message)+'</small>')
  e.field.setAttribute('aria-describedby','mistake')
  e.field.focus();e.field.scrollIntoView({block:'center'});return
 }
 const root=dialog.open?dialog:main,box=root.querySelector('.error'),code=root.querySelector('.login [name=code]')
 // A code that didn't work is cleared, so the next one can be typed straight away.
 if(code&&!e.away){code.value='';code.focus()}
 if(box){box.textContent=e.message;box.scrollIntoView({block:'nearest'})}else toast(e.message)
}
// A test seat is tab-local. Only a verified rehearsal server accepts it.
const seatKey='homies.practice.seat'
function readSeat(){
 const link=location.hash.match(/^#seat\/([a-f0-9-]{36})\/inbox$/)
 if(!link)return false
 sessionStorage.setItem(seatKey,link[1])
 history.replaceState(null,'','#inbox')
 return true
}
readSeat()
function seatHeader(){
 const id=sessionStorage.getItem(seatKey)
 return id?{'X-Test-Seat':id}:{}
}
// While the town restarts, its address answers with a plain error page or nothing.
async function reach(options){
 let res,value
 try{res=await fetch('/api',options);value=await res.json()}catch{}
 if(!value||typeof value!=='object')throw Object.assign(Error(navigator.onLine===false?'You’re offline. What you typed is still here. Try again once you’re connected.':'The town is taking a quick break, probably for an update. What you typed is still here. Try again in a minute.'),{away:true})
 return {res,value}
}
async function api(b){
 const {res,value:v}=await reach(b?{method:'POST',headers:{...seatHeader(),...knownLocals(),'Content-Type':'application/json'},body:JSON.stringify(b)}:{headers:{...seatHeader(),...knownLocals()}})
 if(!b&&me&&!v.me){location.reload();return}
 if(v.error)throw Object.assign(Error(v.error),{status:res.status})
 if(b?.op==='code'||b?.op==='mailCode')return v.ticket
 if(/^(phone|textZone)/.test(b?.op)&&!v.me)return v
 if(!b&&data?.me===v.me&&v.version<data?.version)return
 // The town's unjoined residents rarely change, so the server only resends them when they do.
 if(!v.locals&&v.localsRev&&v.localsRev===data?.localsRev)v.locals=data.locals
 // Names that came with the import are not used for homes.
 for(const p of v.locals||[])p.house=''
 data=v;people=v.people||[];me=by(v.me)
 if(me?.name&&!window.sharedInterests)matching()
 world.contentWindow?.setTownEvent?.(v.event)
 tellConcert()
}
// What two people share is worked out by files only finished members are sent, so they
// load here and not with the page. Nothing waits for them.
let matchingStarted
function matching(){
 if(matchingStarted)return
 matchingStarted=Promise.all([import('/suggestions.js'),import('/common-ground.mjs')]).then(fillShared,()=>{setTimeout(()=>{matchingStarted=undefined},15000)})
}
// Fills in only the lines about what you share. Anything else on screen stays as it is.
let cardShown
function fillShared(){
 for(const [what,draw] of [['likes',likesLine],['reason',reason]])for(const el of document.querySelectorAll('[data-'+what+']')){
  const p=by(el.dataset[what])||neighbour(el.dataset[what])
  if(p)el.outerHTML=draw(p)
 }
 const card=world.contentDocument?.querySelector('#memberActions .residentCard'),html=card&&cardShown&&world.contentWindow.residentCard?.(cardShown)
 if(html)card.outerHTML=html
}
// The concert on the Green follows its own clock, so the map hears of each change.
const tellConcert=()=>{try{world.contentWindow?.setConcert?.(data?.concert)}catch{}}
const knownLocals=()=>data?.localsRev&&data.locals?{'X-Locals':data.localsRev}:{}
const errors='<div class="error" role="alert"></div>'
function form(content,action,feedback=errors){
 return '<form class="stack" data-form="'+action+'">'+content+feedback+'</form>'
}
function show(title,body){
 park();initialFields=null;dialog.innerHTML='<div class="stack">'+header(title,btn('close','×','close'))+body+'</div>'
 const heading=dialog.querySelector('h2')
 heading.id='panelTitle';heading.tabIndex=-1;heading.autofocus=true
 dialog.querySelector('.close').setAttribute('aria-label','Close')
 if(dialog.open)heading.focus({preventScroll:true});else dialog.showModal()
 dialog.scrollTop=0
 if(!dialog.querySelector('.error'))dialog.insertAdjacentHTML('beforeend',errors)
 editorURL=location.href
 window.addEventListener('beforeunload',warnBeforeLeaving)
}
function park(){if(art.parentNode!==document.body){art.hidden=true;document.body.append(art)}}
// The preview and Surprise me both sync their values back into Details.
const discard=$('discard')
// Once someone starts fixing a mistake, its message has done its job.
dialog.addEventListener('input',()=>{clearMistake();const box=dialog.querySelector('.error');if(box)box.textContent=''})
let initialFields,editorURL
function studioFields(){
 const form=dialog.querySelector('form:has(.studioFields,.profileFields)')
 return form?new URLSearchParams(new FormData(form)).toString()+JSON.stringify(draft.style)+(photo??'')+(draftHomes?JSON.stringify(draftHomes):'')+[...form.querySelectorAll('.selectedPassion')].map(e=>e.textContent).join():null
}
// Every dialog with words or choices in it is protected, not only the big editors.
function changedField(e){
 if(e.type==='search'||e.type==='radio'||e.type==='file')return false
 if(e.type==='checkbox')return e.checked!==e.defaultChecked
 if(e.matches('select'))return !e.closest('.shopHead')&&e.selectedIndex!==Math.max(0,[...e.options].findIndex(o=>o.defaultSelected))
 return e.value!==e.defaultValue
}
function dirtyStudio(){
 if(!dialog.open)return false
 return initialFields!=null?studioFields()!==initialFields:[...dialog.querySelectorAll('input,textarea,select')].some(changedField)
}
function warnBeforeLeaving(e){
 if(dirtyStudio()||houseWaiting?.unsaved){e.preventDefault();e.returnValue=true}
}
function requestClose(){
 if(!dirtyStudio())return dialog.close()
 if(!discard.open)discard.showModal()
}
dialog.oncancel=e=>{e.preventDefault();requestClose()}
$('keepEditing').onclick=()=>discard.close()
$('discardChanges').onclick=()=>discard.close('discard')
discard.onclose=()=>{
 const leave=discard.returnValue==='discard'
 discard.returnValue=''
 if(!leave){
  if(location.href!==editorURL)history.replaceState(history.state,'',editorURL)
  return
 }
 dialog.close()
 if(location.href!==editorURL)render()
}
dialog.onclose=()=>{
 if(dialog.open)return
 initialFields=null
 if(!houseWaiting?.unsaved)window.removeEventListener('beforeunload',warnBeforeLeaving)
 if(dialog.contains(art))park()
 askLater()
}
const logo='<div class="brand"><i>✴</i>Homies Town</div>'
let inviteCode=location.hash.match(/^#invite\/([a-zA-Z0-9_-]{32})$/)?.[1]
let mailTicket,groupEmail='',groupKey=location.hash.match(/^#join\/([a-zA-Z0-9_-]{32})$/)?.[1]
if(groupKey)sessionStorage.setItem('groupLink',groupKey)
if(inviteCode||groupKey)history.replaceState(null,'','#town')
groupKey||=sessionStorage.getItem('groupLink')
// phone-in.js runs first. A step from before the invite link was opened may never have
// sent a code, so the link starts afresh.
if(groupKey&&phoneStep.at&&phoneStep.key!==groupKey){phoneStep={};sessionStorage.removeItem('phoneStep')}
if(spare&&spare.key!==(groupKey||''))keepSpare()
// Fetching the code means leaving for the mail app, and phones often reload the page
// on the way back. The code screen waits here for as long as the code works.
const codeSent=(()=>{try{const v=JSON.parse(localStorage.codeSent||'null');return v&&Date.now()-v.at<600000?v:null}catch{return null}})()
if(codeSent&&(!groupKey||codeSent.key)){groupEmail=codeSent.email;mailTicket=codeSent.ticket;groupKey||=codeSent.key||undefined}
const mailUntil=()=>{try{return JSON.parse(localStorage.codeSent).at+600000}catch{return 0}}
function rememberCode(email){
 try{email?localStorage.codeSent=JSON.stringify({email,ticket:mailTicket,key:groupKey,at:Date.now()}):localStorage.removeItem('codeSent')}catch{}
}
let lastEmail='',introTexts=false,phone='',step=0,draft,angle=0,photo
let region='US'
function phoneFields(label,value){
 const lib=window.TownPhone
 if(!lib)return input('phone',label,value,32,'type="tel" autocomplete="tel" required')+'<small>US and Canada use 10 digits. For other countries include + and the country code.</small>'
 const initial=lib.numberInfo(value,region)
 if(initial?.country)region=initial.country
 const choices=lib.countries().map(c=>'<option value="'+c.id+'" data-prefix="'+c.prefix+'"'+(c.id===region?' selected':'')+'>'+esc(c.name)+' ('+c.prefix+')</option>').join('')
 return '<div class="mobile-fields"><label>Country<span class="dial"><select name="country" aria-label="Country calling code">'+choices+'</select><span aria-hidden="true"></span></span></label>'+
  input('phone',label,initial?.local||value,32,'type="tel" autocomplete="tel" required')+'</div>'
}
function setupPhone(root=main){
 const tel=root.querySelector('[name=phone]'),pick=root.querySelector('[name=country]')
 if(!pick||!tel)return
 function update(format){
  const parsed=TownPhone.numberInfo(tel.value,pick.value)
  if(format&&parsed?.country&&/^\s*(?:\+|00|011)/.test(tel.value)){
   pick.value=parsed.country
   tel.value=parsed.local
  }
  region=pick.value
  pick.nextElementSibling.textContent=region+' '+pick.selectedOptions[0].dataset.prefix+' ▾'
  tel.placeholder=['US','CA'].includes(region)?'202 555 0100':'Local number'
  const abroad=root.querySelector('#abroad')
  if(abroad&&!abroad.dataset.keep)abroad.hidden=!(parsed?.country?!['US','CA'].includes(parsed.country):/^\s*(\+|00)\s*[2-9]/.test(tel.value)||!['US','CA'].includes(region))
 }
 pick.onchange=()=>update(false)
 tel.oninput=()=>update(false)
 tel.onblur=()=>update(true)
 update(false)
}
function login(code=false){
 const demo=data.demo
 if(data.groupPilot){
  if(data.phoneSignIn&&!byEmail&&!groupEmail)return phoneLogin()
  const returning=!groupKey&&data.emailPilot
  const contents=!groupKey&&!returning?'<p>Open the link in your group chat to join this town.</p>':
   !data.emailPilot?'<p>Make your own avatar and home. Keep using this browser to come back. Signing out loses access.</p>'+btn('join','Create my character','primary')+errors:
   groupEmail?'':
   form((returning?'<p>Sign in with the email you joined with.</p>':'')+input('email','Your email',lastEmail,254,'type="email" autocomplete="email" required')+errors+submit('Email me a code')+(data.phoneSignIn?btn('phoneInstead','Use my phone number','ghost'):'')+(data.lookOpen?btn('look','Look around','ghost'):''),'mailCode','')
  if(groupEmail&&data.emailPilot&&(groupKey||returning)){
   codeScreen({title:'Check your email',to:groupEmail,change:'changeEmail',label:'Email code',job:'mailLogin',resend:'resendMail',other:data.phoneSignIn&&['phoneInstead','Use my phone number'],
    lines:returning?'<p>If this address has already joined, a code is on its way.</p><p><b>New here, or no code?</b> Open the invite link. If you don’t have it, ask your host.</p>':'',foot:'Nothing yet? It can take a minute. Check spam too.'})
   return readyCode(main)
  }
  main.innerHTML='<div class="login"><div class="panel stack">'+logo+'<h1>'+(returning?'Welcome back':'Join fellow homies')+'</h1>'+contents+(data.emailPilot?'':'<small>Friends’ profiles are private. Sign in to see more. Anyone with the group link can join and see the profile you publish. This guest test resets when the host stops it.</small>')+'</div></div>'
  const code=main.querySelector('[name=code]')
  if(code){
   code.focus()
   code.oninput=()=>{code.value=code.value.replace(/\D/g,'').slice(0,6);if(code.value.length===6)code.form.requestSubmit()}
  }
  return
 }
 if(data.emailPilot){
  main.innerHTML='<div class="login"><div class="panel stack">'+logo+'<h1>Welcome to town</h1>'+
   (inviteCode?'<p>Review your character and interests before other guests see you. You can change anything.</p><small>This one-use email link opens your character on this device. The town lasts until the host ends the test.</small>'+btn('join','Review my character','primary')+errors:'<p>Open your invitation in the browser you used to join, or ask the host for a fresh email.</p>')+'</div></div>'
  return
 }
 if(data.pilot){
  main.innerHTML='<div class="login"><div class="panel stack">'+logo+'<h1>A town for friends</h1>'+
   (inviteCode?'<p>Use a nickname and made-up details. Invited players see your profile and any gifts you add to the catalogue.</p><small>This temporary playtest uses in-town messages only. The town resets when the host stops the session.</small>'+btn('join','Join the playtest','primary')+errors:'<p>Open your personal invite link to join. If you’ve already joined, use the same browser.</p>')+'</div></div>'
  return
 }
 if(data.practice&&!code){
  main.innerHTML='<div class="login"><div class="panel stack">'+logo+
   '<h1>Try both sides</h1><p>Use your own number. You’ll play a new friend and the neighbours you meet.</p>'+
   (data.setup&&!data.verifySms?'<p>Connect Twilio on the Mac first, then refresh this page.</p>':data.viaPhone&&!data.paired&&!data.ownerDevice?'<p>Use the host’s Tailscale account or start this private test on the Mac.</p>':
   form(phoneFields('Your mobile number',phone)+
   (data.verifySms&&!data.sms?'<small>Twilio sends your sign-in code by SMS. Introductions stay in your town inbox until you connect a messaging service.</small>':
   check('introTexts','Send both sides of test introductions to my phone',introTexts)+
   '<small>'+(data.sms?'Carrier SMS test. Only use your own mobile number.':'This test uses iMessage from your Mac. Self-messages may arrive silently. Carrier SMS is off.')+'</small>')+
   submit('Send my code'),'code'))+(!data.viaPhone&&data.setup?'<small><a href="http://127.0.0.1:4286/">Set up Twilio SMS</a></small>':'')+'</div></div>'
  setupPhone()
  return
 }
 main.innerHTML='<div class="login"><div class="panel stack">'+logo+
 (code?'<h1>'+(demo?'Enter the demo code':'Check your phone')+'</h1><p>'+(demo?'Use <b>123456</b> to continue. No texts are sent.':data.practice&&data.verifySms?'Enter the six-digit SMS code within five minutes.':data.practice&&!data.sms?'Find the six-digit code in Messages. It expires in five minutes.':'If your number is on the list, you’ll get a six-digit code.')+'</p>'+form(input('code','Code for '+esc(phone),'',6,'inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}"')+submit('Enter town')+btn('phone','Change number','ghost')+(demo?'':btn('resend','Send again','ghost')),'login'):
 '<h1>A little 3D town for friends</h1><p>On your first visit, choose a name and interests, then preview your avatar and house. Explore the streets and meet neighbours on the Green.</p>'+
 (demo?'<div class="demo"><b>Local demo · No texts sent</b><br>Use the number below to try life in a fictional town.</div>':'<p>Sign in with the number your friend has on the town list.</p>')+
 form(phoneFields(demo?'Demo number':'Mobile number',demo?phone||'+12025550100':phone)+(demo?'':check('introTexts','Text me about introductions, wassups and messages',introTexts)+'<small>Optional. Includes profile links, never what a message says. Frequency varies. Reply STOP to opt out.</small>')+submit(demo?'Show demo code':'Get a code')+(demo?'':'<small>We’ll text one sign-in code. Other texts are optional. Message and data rates may apply.</small>'),'code')+
 (demo?'<details><summary>Try a different resident</summary><div class="row">'+['Juniper','Pip','Marigold','Otter','Kit'].map((n,i)=>btn('demo',n,'',String(i+1))).join('')+'</div></details>':''))+'</div></div>'
 if(!code)setupPhone()
 if(code){
  const e=document.querySelector('[name=code]');e.focus()
  e.oninput=()=>{if(/^\d{6}$/.test(e.value))e.form.requestSubmit()}
 }
}
// A passion owns its details. Flatten once for the map, search and older clients.
const normPassion=t=>t.trim().toLowerCase().replace(/(five|5)\s*rhythms/g,'5rhythms').replace(/contact improvisation/g,'contact improv').replace(/dostoyevsky/g,'dostoevsky').replace(/^theatre$/,'theater')
let passionMenuSource,passionMenu,menuByName,menuByDetail,updateOpenPicker
function setPassionMenu(source){
 if(!source||source===passionMenuSource)return
 passionMenu=JSON.parse(source).map(([name,icon,options,hint])=>({name,icon,options:options.split('|'),hint}))
 menuByName=new Map(passionMenu.map(p=>[normPassion(p.name),p]))
 menuByDetail=new Map(passionMenu.slice().reverse().flatMap(p=>p.options.map(t=>[normPassion(t),p])))
 passionMenuSource=source
 updateOpenPicker?.()
}
setPassionMenu($('passion-menu').textContent)
let checkingPassionMenu=false
async function refreshPassionMenu(){
 if(!(data?.demo||data?.practice)||document.hidden||checkingPassionMenu)return
 checkingPassionMenu=true
 try{
  const response=await fetch('/',{cache:'no-store'})
  if(!response.ok)return
  const page=new DOMParser().parseFromString(await response.text(),'text/html')
  setPassionMenu(page.getElementById('passion-menu')?.textContent)
 }catch{}finally{checkingPassionMenu=false}
}
const menuEntry=t=>menuByName.get(normPassion(t))
const detailParent=t=>menuByDetail.get(normPassion(t))
const comparePassions=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})
function passionGroups(p){
 const somaticsName=name=>normPassion(name)==='bodywork'?'Somatics':name
 const somaticsDetail=detail=>normPassion(detail)==='reiki'?'Reiki / energywork':detail
 if(Array.isArray(p.passions))return p.passions.map(row=>{
  const name=somaticsName(row.name)
  return name==='Somatics'?{name,details:[...new Set(row.details.map(somaticsDetail))]}:row
 })
 const groups=[]
 for(const savedTag of p.tags||[]){
  const tag=somaticsDetail(somaticsName(savedTag))
  const parent=menuEntry(tag)||detailParent(tag)||(normPassion(tag)==='house dance'?menuEntry('Dance'):null)
  const name=parent?.name||tag
  let row=groups.find(r=>r.name===name)
  if(!row){row={name,details:[]};groups.push(row)}
  if(normPassion(name)!==normPassion(tag))row.details.push(tag)
 }
 return groups
}
function tagEditor(){
 return '<div class="passions"><div class="passionIntro"><p><strong>Choose up to 5.</strong> Your avatar might get up to these activities in town.</p><output class="tally" aria-live="polite"></output></div><div class="selectedPassions" role="group" aria-label="Selected passions" hidden></div><div class="passionGrid"></div><div class="specifics" hidden></div><div class="passionAlert" role="status"></div></div>'
}
let emailAlerts=true
let currentPicker
function mountPicker(){
 const root=document.querySelector('.passions'),grid=root.querySelector('.passionGrid'),tray=root.querySelector('.specifics'),status=root.querySelector('.passionAlert')
 const selected=structuredClone(passionGroups(draft)),removed=new Map()
 const selectedList=root.querySelector('.selectedPassions')
 let active=null,refreshDetails
 const find=t=>selected.find(r=>normPassion(r.name)===normPassion(t))
 const buttons=new Map()
 const label=t=>menuEntry(t)?.icon||'✦'
 function addButton(name){
  const el=document.createElement('button')
  el.type='button';el.className='passion';el.setAttribute('aria-label',name)
  el.innerHTML='<span aria-hidden="true">'+label(name)+'</span>'+esc(name)+'<i aria-hidden="true"></i>'
  el.onclick=()=>{
   const row=find(name)
   if(row)removePassion(row)
   else open(name)
  }
  const next=Array.from(grid.children).find(button=>button.matches('.passion')&&
   (button.matches('.custom')||comparePassions(name,button.getAttribute('aria-label'))<0))
  grid.insertBefore(el,next||null);buttons.set(name,el)
 }
 function sync(updateSelection=true){
  const count=selected.length
  grid.querySelectorAll('.passion').forEach(b=>b.removeAttribute('aria-disabled'))
  root.querySelector('.tally').textContent=count+' / 5'
  root.classList.toggle('limit',count>=5)
  for(const [name,el] of buttons){
   const row=find(name)
   if(!row&&count>=5)el.setAttribute('aria-disabled','true')
   el.setAttribute('aria-pressed',!!row)
   el.setAttribute('aria-expanded',active===name)
   el.querySelector('i').textContent=row?.details.length|| (row?'✓':'')
  }
  if(count>=5)other.setAttribute('aria-disabled','true')
  if(!updateSelection)return
  selectedList.hidden=!count
  selectedList.replaceChildren(...selected.slice().sort((a,b)=>comparePassions(a.name,b.name)).map(row=>{
   const chip=document.createElement('div')
   chip.className='selectedPassion'
   const edit=document.createElement('button')
   edit.type='button'
   edit.textContent=row.name
   edit.setAttribute('aria-label','Edit '+row.name+' details')
   edit.onclick=()=>{
    if(active!==row.name)open(row.name)
    if(active===row.name)tray.querySelector('.chip, input')?.focus({preventScroll:true})
   }
   const button=document.createElement('button')
   button.type='button'
   button.textContent='×'
   button.setAttribute('aria-label','Remove '+row.name)
   button.onclick=()=>removePassion(row)
   chip.append(edit,button)
   return chip
  }))
  status.textContent=count>5?'You have '+count+' interests saved. Keep up to five to update your list.':''
 }
 function removePassion(row){
  removed.set(row.name,row)
  selected.splice(selected.indexOf(row),1)
  if(active===row.name)close(false)
  else sync()
  buttons.get(row.name)?.focus({preventScroll:true})
 }
 function close(focus=true){
  const el=buttons.get(active)||other
  tray.hidden=true;tray.replaceChildren();active=null;refreshDetails=null;sync()
  if(focus)el.focus({preventScroll:true})
 }
 function insert(){
  if(tray.hidden)return
  const el=buttons.get(active)||other
  grid.append(tray)
  const y=el.offsetTop
  const row=Array.from(grid.children).filter(o=>o!==tray&&o.offsetTop===y)
  row.at(-1)?.after(tray)
 }
 function customField(title,example,add){
  const line=document.createElement('div')
  line.className='passionField'
  line.innerHTML='<input maxlength="48" autocomplete="off" aria-label="'+title+'" placeholder="'+esc(example)+'"><button type="button">Add</button>'
  const input=line.firstChild
  const apply=()=>{const value=input.value.trim().replace(/\s+/g,' ');if(value&&add(value))input.value=''}
  // Enter can also just accept a word the keyboard is building. Safari marks that with 229.
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();apply()}}
  line.lastChild.onclick=()=>{apply();input.focus()}
  tray.append(line)
  return input
 }
 function commitPending(){
  const input=tray.querySelector('input')
  if(!input?.value.trim())return true
  input.nextElementSibling.click()
  return !input.isConnected||!input.value.trim()
 }
 function toggleDetail(t){
  const row=find(active),chunk=normPassion(t)
  const i=row.details.findIndex(x=>normPassion(x)===chunk)
  if(i>=0)row.details.splice(i,1)
  else{
   if(row.details.length>=12){tray.querySelector('small').textContent='Choose up to 12 details for this passion.';return false}
   row.details.push(t)
  }
  sync()
  return true
 }
 function showDetails(row){
  tray.innerHTML='<div class="between"><b>'+esc(row.name)+'</b><button type="button" class="drop">Remove</button></div><small role="status">Choose any that fit. Together they count as one passion.</small><div class="choices"></div>'
  tray.querySelector('.drop').onclick=()=>removePassion(row)
  const choices=tray.querySelector('.choices')
  const displayed=new Map()
  function option(t){
   const key=normPassion(t)
   if(displayed.has(key))return displayed.get(key)
   const b=document.createElement('button')
   b.type='button';b.className='chip';b.textContent=t;b.setAttribute('aria-label',t)
   b.setAttribute('aria-pressed',row.details.some(v=>normPassion(v)===key))
   b.onclick=()=>{
    if(toggleDetail(t)){
     b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')
     tray.querySelector('small').textContent='Choose any that fit. Together they count as one passion.'
    }
   }
   const next=Array.from(choices.children).find(chip=>comparePassions(t,chip.textContent)<0)
   displayed.set(key,b);choices.insertBefore(b,next||null);return b
  }
  const field=customField('Add a detail','Add a specific interest',value=>{
   const key=normPassion(value)
   if(menuEntry(value)){tray.querySelector('small').textContent='Choose that as a main passion.';return false}
   const parent=detailParent(value)
   if(parent&&!displayed.has(key)){tray.querySelector('small').textContent='You’ll find that under '+parent.name+'.';return false}
   if(!row.details.some(v=>normPassion(v)===key)&&!toggleDetail(value))return false
   option(value).setAttribute('aria-pressed','true');return true
  })
  refreshDetails=()=>{
   const information=menuEntry(row.name)
   const options=[...information?.options||[],...row.details]
   const keys=new Set(options.map(normPassion))
   for(const [key,chip] of displayed)if(!keys.has(key)){
    if(chip===document.activeElement)field.focus({preventScroll:true})
    chip.remove();displayed.delete(key)
   }
   for(const t of options)option(t)
   field.placeholder=information?'e.g. '+information.hint:'Add a specific interest'
  }
  refreshDetails()
  tray.insertAdjacentHTML('beforeend','<button type="button" class="doneDetail">Done</button>')
  tray.lastChild.onclick=()=>{if(commitPending())close()}
 }
 function open(name,adding=false){
  if(!adding&&!commitPending())return
  if(active===name){close();return}
  if(!find(name)&&selected.length>=5){
   status.textContent='Remove one of your selected passions to make room.'
   selectedList.scrollIntoView({block:'nearest'});return
  }
  close(false)
  active=name
  tray.hidden=false
  if(name){
   if(!find(name))selected.push(removed.get(name)||{name,details:[]})
   showDetails(find(name))
  }else{
   tray.innerHTML='<b>Another passion</b><small role="status">This uses one of your five spots.</small>'
   customField('Another passion','e.g. Linguistics',t=>{
    const detail=detailParent(t)
    if(detail&&!menuEntry(t)){
     open(detail.name,true)
     const match=detail.options.find(o=>normPassion(o)===normPassion(t))
     if(!find(detail.name)?.details.some(d=>normPassion(d)===normPassion(match)))Array.from(tray.querySelectorAll('.chip')).find(b=>b.textContent===match)?.click()
     return true
    }
    const standard=menuEntry(t)?.name
    const existing=[...buttons.keys()].find(k=>normPassion(k)===normPassion(t))
    const name=standard||existing||t
    if(!buttons.has(name))addButton(name)
    open(name,true);return true
   })
  }
  sync();insert()
  if(!name)tray.querySelector('input').focus({preventScroll:true})
  const box=tray.getBoundingClientRect()
  if(box.bottom>innerHeight-20||box.top<0||dialog.open)tray.scrollIntoView({block:'nearest'})
 }
 for(const entry of passionMenu)addButton(entry.name)
 for(const row of selected)if(!buttons.has(row.name))addButton(row.name)
 const other=document.createElement('button')
 other.type='button';other.className='passion custom';other.textContent='＋ Other'
 other.onclick=()=>open('')
 grid.append(other)
 sync()
 updateOpenPicker=()=>{
  if(!root.isConnected){updateOpenPicker=null;return}
  const names=new Set([...passionMenu.map(entry=>entry.name),...selected.map(row=>row.name)])
  let changed=false
  for(const [name,button] of buttons)if(!names.has(name)){
   if(button===document.activeElement)other.focus({preventScroll:true})
   button.remove();buttons.delete(name);changed=true
  }
  for(const name of names)if(!buttons.has(name)){addButton(name);changed=true}
  if(changed){
   sync(false)
   const focused=document.activeElement
   insert()
   if(focused instanceof HTMLElement&&focused.isConnected&&document.activeElement!==focused)focused.focus({preventScroll:true})
  }
  refreshDetails?.()
 }
 root.onkeydown=e=>{
  if(e.key==='Escape'&&!tray.hidden){e.preventDefault();close()}
 }
 // Keeping progress must never press Add on a word that is still being typed.
 currentPicker=(typing=false)=>{
  if(!typing&&(!commitPending()||selected.length>5))throw Error('Check your selections before continuing.')
  draft.passions=selected
  draft.tags=[...new Set([...selected.map(p=>p.name),...selected.flatMap(p=>p.details)])]
 }
}
function designWords(mode,onboard=false){
 const look=mode==='avatar'
 return '<div class="stack tight designer" data-mode="'+mode+'">'+
  area('prompt',look?'Create a new avatar'+(data.avatarAI?' with AI':''):'Create a new house'+(data.avatarAI?' with AI':''),'',1200).replace('<textarea','<textarea rows="2" placeholder="'+(look?'Describe it: a lizard in a linen suit, riding a cloud':'Describe it: a mossy mushroom house with round windows')+'"')+
  '<div class="row">'+(data.avatarAI?'':btn('apply','Preview colours & styles','primary'))+(look?'':btn('shuffle',!onboard?'Surprise me':'Randomise house'))+'</div></div>'
}
function mountVoice(root){
 if(typeof data.avatarAI!=='boolean')return
 const style=draft.style
 import('/dictate.js').then(({mount})=>{
  mount.maker=data.designedBy
  if(style===draft?.style)for(const panel of root.querySelectorAll('.designer'))mount(root,data.avatarAI,style,()=>syncControls(root),value=>{applied=value},panel,data.localAI)
 }).catch(()=>{}) // Local controls remain usable if the optional module fails to load.
}
const settled=()=>!!(characterChoice||data.welcome)
// Joining takes a few minutes. Keep what they've made in this tab, so a reload or
// signing in again brings them back to the same step with nothing lost.
let joinWords={}
function keepJoining(){
 const f=main.querySelector('form[data-form=onboard]')
 if(!f||!me||me.name||!draft)return
 if(f.elements.name)draft.name=f.elements.name.value
 if(step===2)currentPicker(true)
 for(const d of f.querySelectorAll('.designer'))joinWords[d.dataset.mode]=d.querySelector('[name=prompt]').value
 try{sessionStorage.joining=JSON.stringify({id:me.id,draft,step,editMode,characterChoice,words:joinWords})}catch{}
}
const forgetJoining=()=>{joinWords={};try{sessionStorage.removeItem('joining')}catch{}}
function resumeJoining(){
 let kept
 try{kept=JSON.parse(sessionStorage.joining||'null')}catch{}
 if(kept?.id!==me.id||!kept.draft?.style)return false
 ;({draft,step,editMode,characterChoice}=kept)
 joinWords=kept.words||{}
 onboarding()
 return true
}
for(const kind of ['input','change','click'])document.addEventListener(kind,()=>setTimeout(keepJoining))
window.addEventListener('pagehide',keepJoining)
function onboarding(){
 park()
 const stages=['What should we call you?','Make yourself at home','What are your enduring passions and current fascinations?']
 const body=step===0?input('name','Display name',draft.name,48,'autocomplete="nickname" required')+(data.groupPilot?'':'<small>Only people on the town list can see your profile.</small>')+(data.emailPilot&&!data.phoneSignIn?check('emailAlerts','Notify me about introductions, wassups and messages',emailAlerts)+'<small>By email for now. Change this in Inbox.</small>':''):step===2?tagEditor():
  '<div class="previews" role="group" aria-label="Choose a preview">'+
  ['avatar','house'].map(k=>'<button type="button" data-act="preview" data-id="'+k+'" aria-pressed="'+(editMode===k)+'">Preview '+k+'</button>').join('')+'</div>'+
  preview()+'<div class="houseShuffle" '+(editMode==='house'?'':'hidden')+'>'+designWords('house',true)+houseControls()+'</div>'+
  '<div class="avatarControls" '+(editMode==='avatar'?'':'hidden')+'>'+avatarControls('onboard-avatar',designWords('avatar'))+'</div>'+
  '<small>You can edit both in town. In Homies, choose Say hi and watch your avatars meet.</small>'
 main.innerHTML='<div class="login"><section class="panel stack">'+logo+'<div class="progress">'+stages.map((_,i)=>'<i class="'+(step>=i?'on':'')+'"></i>').join('')+'</div><h1>'+stages[step]+'</h1>'+form(body+errors+submit(step===2?'Finish':'Continue')+(step?'<div class="between">'+btn('previous','Back','ghost')+(step===1?btn('finish','Skip to town','ghost'):'')+'</div>':'<div class="between">'+(data.canClaim?btn('claimSearch',characterChoice?'Change character':'Find my character','ghost'):'')+btn('logout','Sign out','ghost')+'</div>'),'onboard','')+'</section></div>'
 if(step===2)mountPicker()
 if(step===1){
  // What they typed is still there after Back or a reload.
  for(const d of main.querySelectorAll('.designer'))d.querySelector('[name=prompt]').value=joinWords[d.dataset.mode]||''
  mountVoice(main)
  main.querySelector('.houseShuffle').onchange=main.querySelector('.avatarControls').onchange=e=>{if(e.target.name==='prompt')return;autoSelect(e);readStyle(main);renderStudio()}
  renderStudio()
 }
 scrollTo(0,0)
}
function preview(inside){return '<div class="studio" id="studio">'+btn('rotate','↻ Turn')+(inside?btn('decorate','Decorate inside','decorateInside'):'')+'</div>'}
let editMode='avatar',editor,applied=''
async function renderStudio(){
 const host=$('studio')
 if(!host)return
 const shuffleButton=host.parentElement.querySelector(':scope > [data-act=shuffle]')
 if(shuffleButton){
  shuffleButton.title=shuffleButton.textContent
  shuffleButton.setAttribute('aria-label',shuffleButton.title)
 }
 host.prepend(art);art.hidden=false
 let drawn=await readyStudio()
 if(!host.isConnected)return
 if(drawn)try{updateWardrobe(host);window.previewStyle(draft.style,editMode,angle);markShelf()}catch(e){drawn=false;console.error(e)}
 host.querySelector('.studioTrouble')?.remove()
 if(!drawn)host.insertAdjacentHTML('beforeend','<div class="studioTrouble" role="status"><p>The preview didn’t load.</p>'+btn('redraw','Try again')+'</div>')
}
// Phones drop 3D graphics to save memory and connections fail. Neither may leave
// an empty preview behind, so a lost one is rebuilt on a new canvas.
let readying
function loadStudio(){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/studio.js'
  script.onload=()=>{script.remove();window.previewStyle?resolve():reject(Error('No 3D graphics'))}
  script.onerror=()=>{script.remove();reject(Error('Preview download failed'))}
  document.head.append(script)
 })
}
function readyStudio(){
 return readying??=(async()=>{
  for(let i=0;i<3;i++){
   if(i)await new Promise(ok=>setTimeout(ok,350*i))
   try{await(studio??=loadStudio());if(!window.previewLost())return true}catch{}
   try{window.previewStop?.()}catch{}
   delete window.previewStyle;delete window.previewStop
   const fresh=art.cloneNode();watchStudio(fresh);art.replaceWith(fresh);art=fresh;studio=null
  }
  return false
 })().finally(()=>{readying=null})
}
function watchStudio(canvas){
 const redraw=()=>setTimeout(()=>{if(canvas===art&&$('studio')&&!document.hidden)renderStudio()},400)
 canvas.addEventListener('webglcontextlost',redraw);canvas.addEventListener('webglcontextrestored',redraw)
}
watchStudio(art)
for(const back of ['visibilitychange','pageshow'])addEventListener(back,()=>{if(!document.hidden&&$('studio'))renderStudio()})
function shuffle(){
 const s=draft.style,r=a=>a[Math.floor(Math.random()*a.length)]
 const color=()=>r(['#287671','#e49242','#c44f68','#36628a','#884964','#616332'])
 if(editMode==='avatar')Object.assign(s,{look:Math.floor(Math.random()*30),style:r(['bob','short','curls','long','ringlets']),shirt:color()})
 else Object.assign(s,{structure:[],houseArt:[],foundation:'ground',paint:color(),roof:color(),shape:r(['shop','dome','tower','cottage'])})
 renderStudio()
}
const dreamTitle='What dreams are you trying to achieve right now?'
const hint='Think love, friends, work, collaborations, fun, God, mysticism, spirituality, what’s blocking you, or anything else.'
const outfitNames=['Sorbet shirt','Sun king suit','Afterglow coat','Orchid dress','Ink garden coat','Midnight dress',
 'Clementine puffer','Lagoon suit','Poppy dress','Borough tee','Signal sweater','Saffron coat','Carnation suit','Ballet dress',
 'Conductor suit','Kite puffer','Marina jumpsuit','Tide shirt','Festival dress','Poet coat','Kestrel suit','Tulip sweater',
 'Malachite jumpsuit','Violet hour dress','Radio tee','Polaris puffer','Botanist coat','Samba shirt','Harbour suit','Anemone dress']
// Small paper cutouts, so comparing thirty fabrics needs just one WebGL model.
function garment({cut,print,accent,bottom,trim},i){
 const dress=cut==='Dress'||cut==='Petal',short=cut==='Tee'||cut==='Petal'
 const hem=dress?'L54 56Q32 63 10 56':cut==='Jumpsuit'?'L50 59H35L32 40L29 59H14':
  cut==='Coat'?'L50 49H14':'V36H17'
 const sleeve=short?'L57 22L48 25L47 20':'Q59 22 60 36L51 38L47 20'
 const other=short?'L16 25L7 22L11 12':'L13 38L4 36Q5 22 11 12'
 const fabric={
  Stripe:'<path d="M2 0v12" stroke-width="4"/>',
  Check:'<path d="M0 0h6v6H0zM6 6h6v6H6z"/>',
  Bloom:'<path d="M6 2v8M2 6h8" stroke-width="4" stroke-linecap="round"/><circle cx="6" cy="6" r="2" fill="'+trim+'"/>',
  Wave:'<path d="M5 0q5 3 0 6t0 6" fill="none" stroke-width="4"/>',
  LED:'<circle cx="3" cy="3" r="2"/><circle cx="9" cy="9" r="2" fill="'+trim+'"/>'
 }[print]||''
 const id='cloth'+i
 const paint=print==='Sunset'?
  `<linearGradient id="${id}" x2="20%" y2="100%"><stop stop-color="currentColor"/><stop offset=".6" stop-color="${accent}"/><stop offset="1" stop-color="${trim}"/></linearGradient>`:
  `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${print==='LED'?'#151329':'currentColor'}"/><g fill="${accent}" stroke="${accent}">${fabric}</g></pattern>`
 const detail=cut==='Suit'||cut==='Coat'?`<path fill="#fff7df" d="M23 6l9 22 9-22z"/><path fill="${accent}" d="M23 5l-5 9 5 1-2 4 11 10 11-10-2-4 5-1-5-9-9 21z"/>`:
  cut==='Puffer'?`<path stroke="${accent}" stroke-width="3" d="M17 15h30M17 23h30M17 31h30M32 8v28"/>`:
  `<path stroke="${trim}" fill="none" stroke-width="3" d="M24 5q8 13 16 0M17 32h30"/>`
 return `<svg aria-hidden="true" viewBox="0 0 64 64"><defs>${paint}</defs>
 <path fill="${bottom}" d="M17 31h30l1 28H35l-3-18-3 18H16z"/>
 <path fill="url(#${id})" stroke="#163338" stroke-opacity=".35" stroke-width="1.5" d="M11 12L24 5Q32 13 40 5L53 12${sleeve}${hem}L17 20${other}Z"/>${detail}</svg>`
}
function updateWardrobe(host){
 const root=host.closest('form'),rack=root.querySelector('.outfits')
 if(!rack)return
 const {look,shirt}=draft.style
 const caption=host.querySelector('.lookName')
 if(!caption){
  host.insertAdjacentHTML('beforeend','<div class="lookName">'+
   '<button type="button" data-act="wear" data-id="prev" aria-label="Previous outfit">‹</button>'+
   '<strong aria-live="polite"></strong><button type="button" data-act="wear" data-id="next" aria-label="Next outfit">›</button></div>')
 }
 host.querySelector('.lookName').hidden=editMode!=='avatar'
 if(editMode!=='avatar')return
 if(!rack.children.length&&window.outfitRecipes){
  rack.innerHTML=outfitNames.map((name,i)=>btn('wear',garment(window.outfitRecipes[i],i)+name,'',i)).join('')
 }
 rack.style.setProperty('--cloth',shirt)
 const label=host.querySelector('strong')
 const changed=label.textContent!==outfitNames[look]
 if(changed){
  label.textContent=outfitNames[look]
  for(const [i,b] of [...rack.children].entries()){
   b.setAttribute('aria-pressed',i===look)
   b.setAttribute("aria-label",outfitNames[i])
   b.tabIndex=i===look?0:-1
  }
  if(!reduced.matches)label.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],180)
 }
 if(changed||rack.dataset.columns!==getComputedStyle(rack).gridTemplateColumns){
  rack.dataset.columns=getComputedStyle(rack).gridTemplateColumns
  const active=rack.children[look]
  if(active&&rack.clientHeight){
   if(active.offsetTop<rack.scrollTop)rack.scrollTop=active.offsetTop-4
   else if(active.offsetTop+active.offsetHeight>rack.scrollTop+rack.clientHeight)
    rack.scrollTop=active.offsetTop+active.offsetHeight-rack.clientHeight+4
  }
 }
}
function option(key,label){
 const list=data.studioOptions?.[key],s=draft.style
 if(!list)return ''
 const art={shape:'houseArt',craft:'rideArt',mask:'headArt'}[key]
 return select(key,label,list.map(k=>[k,k==='custom'?'AI sculpture':k[0].toUpperCase()+k.slice(1)]),s[key]??list[0]).replace('value="custom"',art&&!s[art]?.length?'value="custom" disabled':'value="custom"')
}
function avatarControls(group,words=''){
 const s=draft.style
 const icons={
  Hair:'M4 19V10a8 8 0 1 1 16 0v9h-4M4 12Q11 11 12 6Q14 11 20 12M7 12v3a5 5 0 0 0 10 0v-3',
  Body:'M15 5a3 3 0 1 1-6 0a3 3 0 1 1 6 0M4 20l1-6q1-4 7-4t7 4l1 6H4z',
  Outfit:'M8 3Q12 9 16 3l6 4-3 5-2-1v10H7V11l-2 1-3-5z',
  Accessories:'M2 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0m12 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M10 13q2-2 4 0M2 13l2-8m18 8-2-8',
  Movement:'M19 4a2 2 0 1 1-4 0a2 2 0 1 1 4 0M4 11l5-4 5 2 3 4h4M14 9l-4 6 5 2-1 5M10 15l-4 5H2'
 }
 const section=(title,body)=>'<details name="'+group+'"'+(title===(words?settled()?'Outfit':'':'Body')?' open':'')+'><summary><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[title]+'"/></svg>'+title+'</summary><div class="grid two section">'+body+'</div></details>'
 const color=(key,label)=>input(key,label,s[key],7,'type="color"')
 return (words?'<details name="'+group+'"'+(settled()?'':' open')+'><summary>Describe</summary><div class="grid section">'+words+'</div></details>':'')+section('Body',select('bodyType','Body type',[['androgynous','Androgynous'],['male','Male'],['female','Female']],s.bodyType||'androgynous')+
   select('height','Height',[['shorter','Shorter'],['standard','Standard'],['taller','Taller']],s.height||'standard')+
   select('build','Build',[['outfit','Outfit default'],['slim','Slim'],['balanced','Balanced'],['athletic','Athletic'],['broad','Broad'],['full','Full'],['stocky','Stocky']],s.build||'outfit')+color('skin','Skin tone')+option('shoulders','Shoulders')+option('waist','Waist')+option('hips','Hips')+option('stature','Torso length')+option('legs','Legs'))+
  section('Hair',select('style','Hair style',[['short','Short'],['curls','Curls'],['short curls','Short curls'],['neck curls','Neck-length curls'],['long curls','Long curls'],['loose','Loose waves'],['bob','Bob'],['crop','Crop'],['long','Long'],['straight','Straight'],['ringlets','Ringlets'],['tight crop','Tight crop'],['bald','Bald']],s.style)+color('locks','Hair colour')+option('mask','Head style')+color('maskColor','Costume colour'))+
  section('Outfit',select('look','Clothing',outfitNames.map((name,index)=>[index,name]),s.look)+color('shirt','Outfit colour')+'<div class="outfits" role="group" aria-label="Outfits"></div>'+option('pattern','Fabric'))+
  section('Accessories',select('pin','Head accessory',[['','None'],...data.pieces.filter(item=>item.slot==='head').map(item=>[item.id,item.name])],s.pin)+
   check('glasses','Glasses',s.glasses)+check('beard','Beard',s.beard)+option('frames','Frames')+option('facialHair','Beard style')+
   option('hat','Headwear')+color('hatColor','Headwear colour')+option('earrings','Earrings')+option('neckwear','Neckwear')+color('metal','Jewellery & frames')+
   option('aura','Aura')+option('back','Wings & back')+color('backColor','Wing & back colour')+btn('clearArt','Clear AI extras','ghost'))+
  (data.motion?section('Movement',select('travelForm','Getting around',Object.entries(data.motion),s.travelForm||'walk')+
   btn('invent','Describe a ride','rideHint')+
   option('craft','Ride')+color('rideColor','Ride colour')+option('pace','Motion')+option('trail','Trail')):'')
}
function houseControls(){
 const s=draft.style
 const section=(name,html)=>'<details name="houseSettings"><summary>'+name+'</summary><div class="grid two section">'+html+'</div></details>'
 const color=(k,label)=>input(k,label,s[k],7,'type="color"')
 return '<div class="houseTabs">'+section('Architecture',option('shape','Building')+option('foundation','Base')+option('windows','Windows')+option('finial','Rooftop')+btn('clearArt','Clear AI extras','ghost'))+
 section('Colours',color('paint','Walls')+color('roof','Roof')+color('trimColor','Trim'))+
 section('Garden',option('emblem','House sign')+option('grounds','Landscaping')+select('garden','Garden decoration',[['','None'],...data.pieces.filter(a=>a.slot==='garden').map(a=>[a.id,a.name])],s.garden))+'</div>'
}
// Saving a new design never throws the last one away. Choosing an earlier one
// only fills the preview. Saving is what switches, and keeps the one it replaces.
const homeStyle=['structure','houseArt','paint','roof','shape','windows','grounds','finial','emblem','foundation','garden','trimColor']
const stylePart=(s,kind)=>Object.fromEntries(Object.entries(s).filter(([k])=>homeStyle.includes(k)===(kind==='house')))
const stylePrint=(s,kind)=>JSON.stringify(Object.entries(stylePart(s,kind)).sort(([a],[b])=>a<b?-1:1))
let shelf=[]
const shelfPictures=new Map()
async function mountShelf(kind){
 const box=dialog.querySelector('.shelf')
 if(!box)return
 try{
  const kept=(await characterRequest({op:'earlier'}))[kind]||[]
  if(!box.isConnected)return
  const note=box.querySelector('small')
  if(!kept.length){note.textContent='When you save a new '+kind+', this one is kept here so you can switch back.';note.hidden=false;return}
  shelf=[{style:stylePart(me.style,kind),house:me.house,now:true},...kept]
  const when=(at,o)=>new Date(at).toLocaleString(undefined,o),day=at=>when(at,{month:'short',day:'numeric'}),time=at=>when(at,{hour:'numeric',minute:'2-digit'})
  box.insertAdjacentHTML('beforeend','<details><summary>Earlier '+kind+'s <span>'+kept.length+'</span></summary><div class="shelfGrid" role="group" aria-label="Earlier '+kind+'s">'+
   shelf.map((e,i)=>btn('shelf','<img alt=""><b>'+(e.now?'Now':esc(kind==='house'&&e.house||'Until '+day(e.at)))+'</b>'+(e.now?'':'<i>'+(kind==='house'&&e.house?'Until '+day(e.at)+', ':'')+time(e.at)+'</i>'),'',i)).join('')+
   '</div><small>Tap one to try it, then save. The '+kind+' you have now stays here.</small></details>')
  box.querySelector('details').ontoggle=e=>{if(e.target.open)drawShelf(box,kind)}
  markShelf()
 }catch{box.remove()} // The editor works the same without the list.
}
// Crops the 3D preview to whatever was drawn, tall towers and small hats alike.
function closeUp(){
 const c=document.createElement('canvas'),k=120/art.width,g=c.getContext('2d',{willReadFrequently:true})
 c.width=120;c.height=Math.max(1,Math.round(art.height*k));g.drawImage(art,0,0,c.width,c.height)
 const d=g.getImageData(0,0,c.width,c.height).data
 let l=c.width,r=0,t=c.height,b=0
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4
  if(Math.abs(d[i]-d[0])+Math.abs(d[i+1]-d[1])+Math.abs(d[i+2]-d[2])>24){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 }
 if(r<=l||b<=t){l=0;r=c.width;t=0;b=c.height}
 const h=Math.max(b-t+1,(r-l+1)/1.15)*1.16,w=h*1.15,x=(l+r+1)/2-w/2,y=(t+b+1)/2-h/2,fill='rgb('+d[0]+','+d[1]+','+d[2]+')'
 c.width=184;c.height=160;g.fillStyle=fill;g.fillRect(0,0,184,160)
 g.drawImage(art,x/k,y/k,w/k,h/k,0,0,184,160)
 return c.toDataURL('image/webp',.85)
}
async function drawShelf(box,kind){
 await renderStudio()
 for(const [i,b] of [...box.querySelectorAll('[data-act=shelf]')].entries()){
  const img=b.querySelector('img')
  if(img.src)continue
  if(!box.isConnected||!box.querySelector('details').open)return
  const style={...me.style,...shelf[i].style},key=kind+stylePrint(shelf[i].style,kind)
  if(!shelfPictures.has(key)){
   // The one 3D canvas draws each small picture and returns to the draft before the screen repaints.
   try{
    window.previewStyle(style,kind,0)
    shelfPictures.set(key,closeUp())
   }finally{window.previewStyle(draft.style,editMode,angle)}
   await new Promise(requestAnimationFrame)
  }
  img.src=shelfPictures.get(key)
 }
}
function markShelf(){
 if(!shelf.length||!dialog.querySelector('.shelf'))return
 const print=stylePrint(draft.style,editMode)
 for(const b of dialog.querySelectorAll('[data-act=shelf]'))b.setAttribute('aria-pressed',stylePrint(shelf[b.dataset.id].style,editMode)===print)
}
function tryShelf(i,b){
 const pick=shelf[i],s=draft.style
 for(const k of Object.keys(stylePart(s,editMode)))delete s[k]
 Object.assign(s,structuredClone(pick.style))
 if(editMode==='house'&&pick.house)b.form.elements.house.value=pick.house
 const field=b.form.querySelector('[name=prompt]')
 field.value='';applied=''
 // Tells the describe box that its last preview and undo no longer apply.
 b.dispatchEvent(new Event('input',{bubbles:true}))
 syncControls()
}
let began
// The parts of the profile this editor changed, so saving leaves the rest alone.
function changes(){
 const differs=(a,b)=>JSON.stringify(a??'')!==JSON.stringify(b??''),keys=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])]
 return [...keys(began,draft).filter(k=>k!=='style'&&differs(began[k],draft[k])),...keys(began.style,draft.style).filter(k=>differs(began.style[k],draft.style[k])).map(k=>'style.'+k)]
}
// While someone decorates inside, "Your house" waits as they left it, with anything unsaved.
let houseWaiting
function decorateInside(){
 const from=location.hash.slice(1)||'town',unsaved=dirtyStudio(),top=dialog.scrollTop
 park()
 houseWaiting={from,unsaved,top,nodes:[...dialog.childNodes],fields:initialFields,draft,began,photo,applied,angle,shelf,url:editorURL}
 dialog.replaceChildren();dialog.close()
 visit(w=>{
  if(!w.decorateHome?.()){toast('The town is still opening.');houseReturn()}
  else if(houseWaiting?.unsaved)window.addEventListener('beforeunload',warnBeforeLeaving)
 })
}
function houseReturn(){
 if(!houseWaiting)return
 if((location.hash.slice(1)||'town')!==houseWaiting.from)return go(houseWaiting.from)
 const w=houseWaiting;houseWaiting=null
 dialog.replaceChildren(...w.nodes)
 ;({draft,began,photo,applied,angle,shelf}=w);draftHomes=null;editor=editMode='house'
 if(!dialog.open)dialog.showModal()
 initialFields=w.fields;editorURL=location.href;dialog.scrollTop=w.top
 window.addEventListener('beforeunload',warnBeforeLeaving)
 renderStudio()
}
function edit(key){
 if(key==='house'&&houseWaiting){houseWaiting.from=location.hash.slice(1)||'town';return houseReturn()}
 editor=key;draft=structuredClone(me);began=structuredClone(me);draftHomes=null;photo=undefined;applied=''
 const p=draft,s=p.style
 const slot=(kind,label,k)=>select(k,label,[['','None'],...data.pieces.filter(a=>a.slot===kind).map(a=>[a.id,a.name])],s[k])
 const color=(k,label)=>input(k,label,s[k],7,'type="color"')
 let body='',title=''
 if(key==='avatar'||key==='house'){
  editMode=key;angle=0
  const avatar=key==='avatar'
  title=avatar?'Your avatar':'Your house'
  const words=designWords(key),kept=data.keepsDesigns?'<div class="shelf"><small hidden></small></div>':''
  shelf=[]
  body=preview(!avatar)+'<div class="studioFields stack">'+(avatar?
   '<div class="avatarControls">'+words+kept+avatarControls('member-avatar')+'</div>':
   words+kept+houseControls())
  if(!avatar)body+=input('house','House name',p.house,50)+area('service','What can visitors ask you about?',p.service)
  body+=errors+'</div>'
 }else if(key==='bio'){
  title='Your profile'
  body='<div class="profileFields stack">'+input('name','Name',p.name,48,'required')+area('bio','About you',p.bio,450)+'<div class="photoRow"><div id="portrait">'+face(me)+'</div><label class="btn photoPick">'+(me.photo?'Change photo':'Add a photo')+'<input type="file" accept="image/*" id="image"></label>'+btn('clearPhoto','Remove photo','ghost')+'</div>'+select('status','Relationship status',[['','Keep this blank'],'Single','In a relationship','Married','It’s complicated'],p.status)+
   '<details class="fold" data-fold="tags"><summary>Interests<small>'+esc((p.passions?.length?p.passions.map(g=>g.name):p.tags).join(', ')||'None yet')+'</small></summary>'+tagEditor()+'</details>'+
   (data.claudeActivities?check('ownActivities','Let Claude invent activities for my character. What you share here is sent to Anthropic, without your name.',!p.plainActivities):'')+
   check('townRomance','Let my character take part in the town’s make-believe romance stories.',!p.noRomance)+
   '<details class="fold" data-fold="links"><summary>Links<small>'+esc(p.links.map(l=>l.label).join(', ')||'None yet')+'</small></summary>'+linkEditor(p)+'</details>'+
   '<details class="fold" data-fold="seeking"><summary>Looking for<small>'+esc((p.seeking||[]).join(', ')||'Not set')+'</small></summary>'+seekingEditor(p)+'</details>'+
   '<details class="fold" data-fold="homes"><summary>Homes and housemates<small>'+esc(homesOf(p).map(h=>homeTitle(p,h)).filter(Boolean).join(', ')||'None yet')+'</small></summary>'+homesEditor(p)+'</details></div>'
 }else if(key==='tags'){title='Your interests';body='<div class="profileFields">'+tagEditor()+'</div>'}
 else if(key==='dream'){title='Dreams';body='<div class="wish">'+TownUI.observatory(p.dream?5:1)+'<small>Visible to members of this town</small></div>'+area('dream',dreamTitle,p.dream,700)+'<small>'+hint+'</small>'}
 else if(key==='news'){title='Life update';body='<small>Visible to members in Homies and on your profile.</small>'+area('news','What’s new?',p.news,240)}
 else if(key==='page'){title='Your page';body=select('theme','Page colours',['Meadow','Sunset','Night','Lilac'],p.theme)+area('extra','Anything else you’d like to share?',p.extra,600)}
 else if(key==='homes'){title='Your homes';body='<div class="profileFields">'+homesEditor(p)+'</div>'}
 else if(key==='seeking'){title='Looking for';body=seekingEditor(p)}
 else if(key==='links'){title='Your links';body='<div class="profileFields">'+linkEditor(p)+'</div>'}
 else if(key==='dates'){title='Open to dates';body='<p>Only other adults who opt in will see this. Your relationship status is separate.</p>'+check('adult','I’m at least 18',p.dating)+check('dating','Show me in Open to dates',p.dating)}
 const styling=key==='house'||key==='avatar'
 show(title,form(body+submit('Save changes'),'edit',styling?'':errors))
 if(key==='links'&&!p.links.length)addLink()
 if(styling){
  mountVoice(dialog)
  mountShelf(key)
  initialFields=studioFields()
  renderStudio()
  dialog.querySelector('form').onchange=e=>{
   if(e.target.name==='prompt')return
   autoSelect(e);readStyle();renderStudio()
  }
 }
 if(key==='page'){
  const picker=dialog.querySelector('[name=theme]')
  picker.closest('label').insertAdjacentHTML('afterend','<div class="hero" aria-hidden="true">'+esc(p.name)+'</div>')
  picker.onchange=()=>picker.closest('label').nextElementSibling.className='hero pagePreview '+picker.value.toLowerCase()
  picker.onchange()
 }
 if(key==='bio'){
  $('image').onchange=upload
  dialog.querySelector('[data-act=clearPhoto]').hidden=!me.photo
  currentPicker=null
  for(const fold of dialog.querySelectorAll('[data-fold]'))fold.ontoggle=()=>{
   if(!fold.open)return
   // Interests nobody opened stay exactly as they were saved.
   if(fold.dataset.fold==='tags'){if(!currentPicker)mountPicker()}
   else if(fold.dataset.fold==='homes'){if(!draftHomes){const clean=!dirtyStudio();startHomes();if(clean)initialFields=studioFields()}}
   else if(fold.dataset.fold==='links'&&!$('links').children.length)addLink(false)
  }
  initialFields=studioFields()
 }
 if(key==='homes'){
  startHomes()
  initialFields=studioFields()
 }
 if(key==='tags')mountPicker()
 if(key==='tags'||key==='links')initialFields=studioFields()
}
// People type addresses the way they say them, so https:// is filled in.
// The server makes the final check on every link.
function webAddress(value){
 const typed=value.trim()
 const url=/^[a-z][a-z\d+.-]*:(?!\d)/i.test(typed)?typed:'https://'+typed.replace(/^\/+/,'')
 if(!/^https?:\/\//i.test(url)||!URL.canParse(url)||!new URL(url).hostname.includes('.'))throw Error('That doesn’t look like a web address. Try something like yoursite.com')
 return url
}
// What someone is here for. The choices match cuties.app.
const seekingChoices=[['Love','💛'],['Friends','👋'],['Collaboration','🛠'],['Wildcard','🃏']]
const seekingTags=p=>chips(seekingChoices.map(([k])=>k).filter(k=>p.seeking?.includes(k)))
const seekingLine=p=>p.seeking?.length?'<small>Looking for '+esc(listed(p.seeking.map(k=>k.toLowerCase())))+'</small>':''
function seekingEditor(p){
 return '<div class="stack tight seekingEditor"><div class="seekingChoices">'+seekingChoices.map(([k,i])=>check('seek'+k,i+' '+k,p.seeking?.includes(k))).join('')+'</div><div class="ofAge">'+check('ofAge','I’m at least 18',p.seeking?.includes('Love')||p.dating)+'</div><small>Pick any that fit. Members who have joined and signed in can see this. Leave them all off to keep it blank.</small></div>'
}
function readSeeking(f){
 const seeking=seekingChoices.map(([k])=>k).filter(k=>f['seek'+k])
 if(seeking.includes('Love')&&!f.ofAge)throw Error('Please confirm you’re at least 18.')
 return {seeking,adult:draft.dating||seeking.includes('Love')}
}
// Homes and the people in them. The first is the house on the map.
const townsperson=id=>by(id)||neighbour(id)
const listed=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1)
const homeTitle=(p,h)=>h.main?houseName(p):h.name
const homesOf=p=>(p.homes||(p===me&&p.house?[{main:true,with:[]}]:[])).filter(h=>!h.main||p.house||h.with.length)
const housemate=w=>townsperson(w.id)?btn('homie',face(townsperson(w.id))+esc(w.name),'doorPerson',w.id):'<span class="plainPerson">'+esc(w.name)+'</span>'
const mateNote=w=>w.off?'<small>only you see this</small>':''
function homeList(p){
 return homesOf(p).map(h=>'<div class="homeEntry"><p class="prose">⌂ '+(homeTitle(p,h)?'Lives at <b>'+esc(homeTitle(p,h))+'</b>'+(h.with.length?', with':''):'Lives with')+'</p>'+(h.with.length?'<div class="row">'+h.with.map(w=>housemate(w)+mateNote(w)).join('')+'</div>':'')+'</div>').join('')
}
function homeSection(p){
 const self=p===me,list=homeList(p)
 if(!list&&!self&&!p.meOnList)return ''
 return line(homesOf(p).length>1?'Homes':'Home',list+(self&&p.homesHidden?'<small>Hidden. Only you can see this.</small>':'')+(p.meOnList==='on'?'<div class="row">'+btn('offHome','Take me off this list','ghost',p.id)+'</div>':p.meOnList==='off'?'<div class="row"><small>You took yourself off '+esc(p.name)+'’s list.</small>'+btn('onHome','Put me back','ghost',p.id)+'</div>':''),self?lineEdit('homes',list,list?'Edit homes':'Add your home'):'','homesTile')
}
// One plain line, for small cards.
function homeLine(p){
 return homesOf(p).filter(h=>h.name||h.with.length).map(h=>'<small>'+esc((homeTitle(p,h)?'Lives at '+homeTitle(p,h):'Lives')+(h.with.length?' with '+listed(h.with.map(w=>w.name)):''))+'</small>').join('')
}
// Set only while a homes editor is open.
let draftHomes
function homesEditor(p){
 return '<div class="stack section"><div id="homes" class="stack"></div>'+btn('homeAdd','＋ Add another home')+check('homesHidden','Hide my homes and housemates',p.homesHidden)+'<small>'+(data.homesSeen?'Members who have joined and signed in can see these.':'Only you can see these for now.')+' If you hide them, you also come off your housemates’ lists. Your house’s name still shows on the map.</small></div>'
}
function startHomes(){
 draftHomes=structuredClone(draft.homes||[])
 if(!draftHomes[0]?.main)draftHomes.unshift({main:true,with:[]})
 drawHomes()
}
function drawHomes(){
 const mistake=dialog.querySelector('.error')
 if(mistake)mistake.textContent=''
 $('homes').innerHTML=draftHomes.map((h,i)=>'<fieldset class="homeEdit stack tight" data-home="'+i+'"><legend>'+(i?'Another home':'Your house on the map')+'</legend>'+
  input('home'+i,'Home name',i?h.name:draft.house,50,'placeholder="'+esc(i?'Sunflower House':me.name+'’s house')+'"')+
  '<b class="matesTitle">Who lives here with you?</b>'+
  '<div class="housemates">'+h.with.map((w,k)=>'<button type="button" class="chip" data-act="mateDrop" data-id="'+i+':'+k+'" aria-label="Remove '+esc(w.name)+'">'+(townsperson(w.id)?face(townsperson(w.id)):'')+esc(w.name)+' <span aria-hidden="true">✕</span></button>').join('')+'</div>'+
  '<label><input aria-label="Who lives here with you?" name="mate'+i+'" maxlength="48" autocomplete="off" autocapitalize="words" placeholder="Type a name"></label><div class="mateMatches stack tight"></div>'+(i?btn('homeDrop','Remove this home','homeDrop',i):'')+'</fieldset>').join('')
 for(const box of $('homes').children){
  const i=Number(box.dataset.home),field=box.querySelector('[name=mate'+i+']'),list=box.querySelector('.mateMatches')
  box.querySelector('[name=home'+i+']').oninput=e=>{if(i)draftHomes[i].name=e.target.value;else draft.house=e.target.value}
  field.oninput=()=>{
   const q=foldedName(field.value),typed=field.value.trim()
   if(!typed){list.innerHTML='';return}
   const rank=p=>Number(!foldedName(p.name).startsWith(q))
   const found=q?people.concat(waitingPeople()).filter(p=>p!==me&&foldedName(p.name).includes(q)&&!draftHomes[i].with.some(w=>w.id===p.id)).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name)).slice(0,5):[]
   list.innerHTML=found.map(p=>btn('matePick',face(p)+'<span class="grow">'+esc(p.name)+'<small>In town</small></span>','person',i+':'+p.id)).join('')+btn('mateName','Add “'+esc(typed)+'” (not in town)','ghost',i)
  }
  // Enter picks nobody by itself, because two people can share a name.
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.focus()}}
 }
}
function addMate(i,w){
 if(draftHomes[i].with.length>=12)throw Error('Up to twelve people per home.')
 draftHomes[i].with.push(w);drawHomes()
 dialog.querySelector('[name=mate'+i+']').focus()
}
function readHomes(){
 const waiting=[...$('homes').querySelectorAll('[name^=mate]')].find(f=>f.value.trim())
 if(waiting){waiting.focus();throw Error('Choose “'+waiting.value.trim().slice(0,48)+'” from the list, or clear that box.')}
 if(draftHomes.some((h,i)=>i&&!h.name.trim()&&!h.with.length))throw Error('Name your other home, or remove it.')
 return draftHomes
}
function linkEditor(p){
 return '<div class="stack section"><div id="links" class="stack">'+p.links.map(linkFields).join('')+'</div>'+btn('linkAdd','＋ Add link')+'<small>Up to six. Everyone in town can see these.</small></div>'
}
function readLinks(){
 return [...$('links').children].flatMap(el=>{
  const l=Object.fromEntries([...el.querySelectorAll('[name]')].map(n=>[n.name,n.value]))
  if(!l.url.trim())return []
  try{return {...l,url:webAddress(l.url)}}catch(e){throw Object.assign(e,{field:el.querySelector('[name=url]')})}
 })
}
function linkFields(l={}){
 return '<div class="stack tight rule">'+input('label','Link name',l.label,40,'placeholder="My website"')+input('url','Web address',l.url,600,'inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="yoursite.com"')+select('where','Show on',[['Both','Profile and house'],['Profile','Profile only'],['House','House only']],l.where)+btn('drop','Remove','ghost')+'</div>'
}
function addLink(focus=true){
 if($('links').children.length>=6)throw Error('Up to six links.')
 $('links').insertAdjacentHTML('beforeend',linkFields());if(focus)$('links').lastElementChild.querySelector('input').focus()
}
async function upload(){
 const file=$('image').files[0]
 if(!file)return
 const save=dialog.querySelector('.primary');save.disabled=true
 try{
 const img=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(img.width,img.height)
 c.width=c.height=320;c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,320,320)
 img.close();photo=c.toDataURL('image/jpeg',.82)
 $('portrait').innerHTML=face({...me,photo,faceAt:null});dialog.querySelector('[data-act=clearPhoto]').hidden=false
 }catch{error(Error('Choose another image.'))}finally{save.disabled=false}
}
function autoSelect(e){
 const el=e.target,f=el.form.elements
 if(el.name==='travelForm'&&el.value==='custom'){
  el.form.querySelector('[data-act=invent]').click()
 }
 if(el.name==='frames')f.glasses.checked=true
 if(el.name==='facialHair')f.beard.checked=true
 if(['craft','pace','rideColor','trail'].includes(el.name))f.travelForm.value='custom'
 if(el.name==='shape'){draft.style.houseArt=[];draft.style.structure=[]}
 if(['mask','legs','craft','travelForm'].includes(el.name)&&draft.style.sculpt?.length){
  const clear=el.name==='mask'?['head','face']:el.name==='legs'?['leg']:['ride']
  draft.style.sculpt=draft.style.sculpt.filter(p=>!clear.includes(p[0]))
 }
}
function readStyle(root=dialog){
 const s=draft.style
 for(const el of root.querySelectorAll('details :is(input,select)[name]:not([name=prompt])'))s[el.name]=el.type==='checkbox'?el.checked:el.name==='look'?Number(el.value):el.value
}
function previewWords(){
 const root=dialog.open?dialog:main
 const field=root.querySelector('.designer[data-mode="'+editMode+'"] [name=prompt]')
 const s=draft.style,txt=field.value.toLowerCase()
 const colors={red:'#b33540',green:'#3a7c44',pink:'#ed87a3',teal:'#127f7a',blue:'#3363a8',yellow:'#fbbe45',gold:'#ebad35',white:'#fff4db',brown:'#773c2a',black:'#241b2b',orange:'#d26e30',purple:'#694b95',blonde:'#ebb856',blond:'#ebb856',grey:'#958f87'}
 let hit=false
 const apply=(k,v)=>{s[k]=v;hit=true}
 for(const word of txt.split(/[,;]| and /)){
  for(const [c,v] of Object.entries(colors))if(word.includes(c))apply(editMode==='avatar'?/hair|blond|cur(l|ly)|bob|locks/.test(word)?'locks':'shirt':word.includes('roof')?'roof':'paint',v)
  if(editMode==='avatar'){
   for(const style of ['bald','short','bob','crop','long','straight','curls','ringlets','tight crop'])if(word.includes(style)||style==='curls'&&word.includes('curly'))apply('style',style)
   for(const k of ['glasses','beard'])if(word.includes(k))apply(k,!/no |without/.test(word))
   if(word.includes('flower'))apply('pin','sunpin')
   for(const key of ['mask','hat','earrings','frames','neckwear','back','craft','pace','trail']){
    for(const choice of data.studioOptions?.[key]||[])if(choice!=='none'&&choice!=='custom'&&word.split(/[^a-z-]+/).includes(choice)){
     apply(key,choice)
     if(key==='frames')apply('glasses',true)
     if(['craft','pace','trail'].includes(key))apply('travelForm','custom')
    }
   }
   for(const k of Object.keys(data.motion||{}))if(k!=='custom'&&word.includes(k))apply('travelForm',k)
  }else{
   for(const k of data.studioOptions?.shape||['shop','tower','dome','cottage'])if(k!=='custom'&&word.includes(k))apply('shape',k)
   if(word.includes('flower'))apply('garden','planter')
  }
 }
 if(!hit)throw Error('Try a colour like blue or red, or pick a style below.')
 root.querySelector('.error').textContent=''
 applied=field.value
 syncControls(root)
}
function syncControls(root=dialog){
 keepJoining()
 for(const [k,art] of Object.entries({shape:'houseArt',craft:'rideArt',mask:'headArt'})){
  const o=root.querySelector('[name='+k+'] option[value=custom]')
  if(o)o.disabled=!draft.style[art]?.length
 }
 for(const el of root.querySelectorAll('details :is(input,select)[name]:not([name=prompt])')){if(el.type==='checkbox')el.checked=draft.style[el.name];else if(draft.style[el.name]!=null)el.value=draft.style[el.name]}
 renderStudio()
}
const editBtn=(key,t='Edit')=>btn('edit',t,'ghost',key)
const links=(p,where)=>p.links.filter(l=>[where,'Both'].includes(l.where)).map(l=>'<a class="btn" target="_blank" rel="noopener noreferrer nofollow ugc" title="'+esc(l.url)+'" href="'+esc(l.url)+'">'+esc(l.label)+' ↗</a>').join('')
function testSeat(id){
 sessionStorage.setItem(seatKey,id)
 history.replaceState(null,'','#inbox')
 location.reload()
}
function seats(){
 const home=by(data.practiceHome)
 const rest=other().sort((a,b)=>Number(b.talk==='sent')-Number(a.talk==='sent')||Number(b===home)-Number(a===home))
 show('Switch sides','<p>Playing as <b>'+esc(me.name)+'</b>. '+(data.practiceAlerts?'Test introductions go to your paired phone.':data.verifySms&&!data.sms?'Only sign-in codes are sent by SMS.':'Texts are off. Sign in again to enable them.')+'</p>'+
  (data.dispatch?'<small>'+esc(data.dispatch)+'</small>':'')+
  rest.map(p=>row(p,p.talk==='sent'?'Answer your wassup':p===home?'Back to your friend':'Open inbox','seat')).join(''))
}
function nav(){
 const section=route.split('/')[0]
 const active=route==='person/'+me.id?'me':['gather','contacts','person'].includes(section)?'contacts':['inbox','activity'].includes(section)?'inbox':'town'
 const unread=data.events.some(e=>e.at>data.lastSeen)
 topBar.hidden=false
 topBar.innerHTML=btn('skip','Skip to the page','skip')+'<button type="button" class="brand" data-act="home" aria-label="Homies Town, back to the map"><i aria-hidden="true">✴</i>Homies Town</button><nav aria-label="Main">'+[['town','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.2 12 4l8 7.2M6.2 9.6V20h11.6V9.6M10 20v-5.4h4V20"/></svg>','Town'],['contacts','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.4" r="3.4"/><path d="M2.8 19.6c0-3.6 2.7-5.8 6.2-5.8s6.2 2.2 6.2 5.8M15.6 5.3a3.4 3.4 0 0 1 0 6.2M17.4 14.2c2.4.7 3.9 2.6 3.9 5.4"/></svg>','Homies'],['inbox','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="5.4" width="17.6" height="13.4" rx="2.4"/><path d="m4 7.4 8 6 8-6"/></svg>','Inbox']].map(([k,i,t])=>
  '<button data-act="go" data-id="'+k+'" '+(active===k?'aria-current="page"':'')+'><b aria-hidden="true">'+i+'</b>'+t+
  (k==='inbox'&&unread?'<i class="dot" title="New activity"></i>':'')+'</button>').join('')+'</nav><div class="right row">'+(data.practice?btn('seats','Switch sides','gold practiceSwitch'):'')+btn('account',face(me)+' Me',active==='me'?'meActive':'')+'</div>'
}
function go(path){
 if(dialog.open)dialog.close()
 if(location.hash==='#'+path)render()
 else location.hash=path
}
// There is one profile page. Opened from the map, it leads back to the same spot there.
let cameFrom=''
function openPerson(id){
 if(!by(id)&&!neighbour(id))return
 if(!route.startsWith('person/'))cameFrom=route
 go('person/'+id)
}
const backButton=()=>cameFrom==='town'?btn('go','← Back to the map','ghost','town'):cameFrom==='inbox'?btn('go','← Inbox','ghost','inbox'):btn('go','← Homies','ghost','contacts')
function wrap(body,narrow=false){
 main.innerHTML='<div class="wrap stack '+(narrow?'narrow':'')+'">'+body+'</div>'
}
const dateLine=at=>esc(new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))
function moments(p,limit=4){
 const self=p.id===me.id
 const entries=(data.moments||[]).filter(e=>(self||e.other===p.id)&&by(e.other))
 const cards=entries.slice(0,limit).map(e=>{
  const q=by(e.other)
  return '<section class="htMoment">'+btn('openPerson',face(q),'portraitButton',q.id)+'<div class="grow"><b>'+esc(momentTitle(e))+'</b><small>'+(self?esc(q.name)+' · ':'')+dateLine(e.at)+'</small></div>'+btn('openPerson','Profile','ghost',q.id)+'</section>'
 })
 show(self?'My activity':'You & '+esc(p.name),'<p class="muted">'+(self?'Recent moments with other avatars.':'Your avatars’ recent moments together.')+'</p>'+
 (cards.join('')||'<p>No shared moments yet.</p>')+
 (entries.length>limit?btn('older','Show more','',p.id):'')+
 '<div class="row">'+(!self&&meetingId!==p.id?btn('wassup','👋 Say wassup','primary',p.id):'')+btn('close','Back to town','ghost')+'</div>')
 dialog.dataset.history=p.id
 dialog.dataset.limit=limit
}
function pickSurprise(p,kind){
 if(kind==='gift')return shop(p)
 const consequence=data.pilot?'It lands in their town inbox.':data.demo?'Demo · In their town inbox. No texts.':'They’ll get an inbox item and a text if they enabled it.'
 show('Play a prank on '+esc(p.name),
  '<div>'+TownUI.choices(kind)+'</div><small class="impact"></small><label class="htNote">Add a message <small>(optional)</small><input name="note" maxlength="100" autocomplete="off"></label><small>'+consequence+'</small>'+
  '<div class="row">'+btn('pop','Play prank','primary',p.id)+btn('cancel','Cancel','ghost')+'</div>')
 const msg=dialog.querySelector('.impact')
 const describe=()=>{msg.textContent=TownUI.item(kind,dialog.querySelector('[name=choice]:checked').value)[3]+'. They can replay it.'}
 dialog.querySelector('.htTools').onchange=describe;describe()
}
async function revealPresent(e,wrapped=false){
 justOpened('gift',e?.from)
 let g=giftInfo(e?.variant)
 if(isReady(g)){await Promise.race([loadReady(),new Promise(r=>setTimeout(r,2500))]);g=inShape(g)}
 show('Your gift','<div class="unwrap">'+medallion(g,'big')+'</div><h3>'+esc(g.name)+' from '+esc(by(e?.from)?.name||'a neighbour')+'</h3>'+
  (e?.body?'<p class="prose">'+esc(e.body)+'</p>':'')+'<div class="row">'+(by(e?.from)?btn('profile','View profile','',e.from):'')+btn('close','Done','primary')+'</div>')
 const box=dialog.querySelector('.unwrap'),party=()=>{ring(true);confetti(dialog,box)}
 // A 3D gift bursts out of its wrapping first. The confetti waits for the lid.
 if(!wrapped||!g.model||matchMedia('(prefers-reduced-motion: reduce)').matches){modelGifts(box);return party()}
 box.addEventListener('giftburst',party,{once:true});modelGifts(box,true)
}
let desired=null,meetingId=null
let characterChoice='',lastFound=[],searchTimer
const foldedName=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
async function characterRequest(body){
 const {res,value}=await reach({method:'POST',headers:{...seatHeader(),'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error(value.error)
 return value
}
let claimQuery=''
function claimSearch(){
 characterChoice='';forgetJoining()
 park()
 if(!me.name)return findYourself()
 show('Find your character','<p>Start with your existing avatar and house.</p><input type="search" id="claimName" aria-label="Search your name" placeholder="Start typing your name" autocomplete="off"><div id="claimList" class="stack tight" aria-live="polite"></div>'+btn('close','Keep my current character','ghost'))
 mountSearch()
}
// The first thing a new friend sees after signing in.
function findYourself(){
 if(dialog.open)dialog.close()
 main.innerHTML='<div class="login"><section class="panel stack">'+logo+'<h1>Are you already in town?</h1><p>Your avatar and house might already be here!</p><input type="search" id="claimName" aria-label="Search your name" placeholder="Start typing your name" autocomplete="off" autocapitalize="words" value="'+esc(claimQuery)+'"><div id="claimList" class="stack tight" aria-live="polite"></div>'+errors+btn('startFresh','I’m new here, start fresh','ghost')+'</section></div>'
 mountSearch()
 scrollTo(0,0)
}
function mountSearch(){
 const field=$('claimName'),list=$('claimList')
 field.oninput=()=>{
  clearTimeout(searchTimer)
  const query=claimQuery=field.value.trim()
  if(!query)list.textContent=''
  else if(!list.children.length)list.textContent='Looking…'
  if(query)searchTimer=setTimeout(async()=>{
   try{
    const results=await characterRequest({op:'characterSearch',query})
    if(!list.isConnected||field.value.trim()!==query)return
    list.innerHTML=results.map(r=>btn('tryCharacter',(r.photo||r.figure?'<img src="'+esc(r.photo||r.figure)+'" alt="">':'<span class="sketch"></span>')+'<span>'+esc(r.name)+'</span>','claimPick match',r.id)).join('')+(results.length&&!me.name?'<small>Finish joining to see more about your friends.</small>':'')||'<small>Nobody by that name is waiting. Try just your first name or a nickname, or start fresh.</small>'
    // Anyone without a picture yet gets a quick drawing.
    for(const b of list.querySelectorAll('.match:has(.sketch)')){
     const r=await character(b.dataset.id),url=b.isConnected&&await sketch(r.style)
     if(!b.isConnected)return
     if(url)b.firstElementChild.innerHTML='<img alt="" src="'+url+'">'
    }
   }catch(e){if(list.isConnected&&!list.querySelector('.match'))list.textContent=e.message}
  },170)
 }
 field.focus()
 if(field.value)field.oninput()
}
const characters=new Map()
async function character(choice,fresh=false){
 if(fresh||!characters.has(choice))characters.set(choice,await characterRequest({op:'characterPreview',choice}))
 return characters.get(choice)
}
// Small pictures of an avatar, drawn by the same 3D preview while nobody is using it.
async function sketch(style){
 const key='avatar'+stylePrint(style,'avatar')
 if(shelfPictures.has(key))return shelfPictures.get(key)
 if($('studio')||!await readyStudio()||$('studio'))return ''
 const easel=document.createElement('div')
 easel.className='easel';document.body.append(easel);easel.append(art);art.hidden=false
 try{
  window.previewStyle(style,'avatar',0)
  shelfPictures.set(key,closeUp())
  return shelfPictures.get(key)
 }catch{return ''}finally{park();easel.remove()}
}
async function tryCharacter(choice){
 const r=await character(choice,true)
 draft=structuredClone(me)
 draft.name=r.name;draft.style=r.style;draft.house=''
 editMode='avatar'
 show('Is this you?',form('<strong class="big">'+esc(r.name)+'</strong>'+preview()+'<div class="row">'+btn('tryArt','Avatar','','avatar')+btn('tryArt','House','','house')+'</div>'+(me.name?check('keepHome','Keep my current house',true)+'<small>Replaces your name and avatar. Your other profile details stay.</small>':'<small>You can change anything next.</small>')+btn('useCharacter',me.name?'Claim this character':'Yes, that’s me','primary',choice)+btn('claimSearch','No, search again','ghost'),'claimPreview'))
 await renderStudio()
}
async function useCharacter(choice){
 if(me.name){
  if(dialog.querySelector('[name=keepHome]').checked){
   draft.house=me.house
   for(const k of homeStyle)draft.style[k]=me.style[k]
  }
  draft.adult=draft.dating
  try{await api({op:'profile',profile:draft,character:choice})}
  catch(e){
   // Nothing was saved. Go back to the search with the reason in view.
   if(e.status===409){claimSearch();error(e);return}
   throw e
  }
  render();toast('Character saved');return
 }
 characterChoice=choice
 dialog.close();park();step=0;onboarding()
}
const mine=p=>!p.fixed&&data.canClaim&&data.localsRev?btn('tryCharacter','This is me','',p.id):''
function neighbourHouse(p){
 $('scene').innerHTML='<div class="tile stack tight">'+header(esc(houseName(p)),btn('done','Done'))+'<div class="row">'+btn('neighbour',face(p)+esc(p.name),'doorPerson',p.id)+btn('inside','Look inside','primary',p.id)+btn('follow','Find on map','',p.id)+mine(p)+'</div></div>'
}
function mapSearch(){
 show('Find a friend','<input type="search" placeholder="Type a name" aria-label="Find a friend" id="mapQuery"><div id="mapMatches" class="stack tight"></div>')
 const f=$('mapQuery')
 f.oninput=()=>{
  const q=foldedName(f.value)
  // Everyone in town, whether or not they've joined. Closest name matches first.
  const rank=p=>Number(!foldedName(p.name).startsWith(q))
  const list=people.concat(waitingPeople()).filter(p=>foldedName(p.name).includes(q)).sort((a,b)=>Number(a===me)-Number(b===me)||(q?rank(a)-rank(b):0)||Number(!!a.local)-Number(!!b.local)||a.name.localeCompare(b.name))
  const more=list.length-40
  $('mapMatches').innerHTML=list.slice(0,40).map(p=>row(p,p===me?'You':'','follow')).join('')+(more>0?'<small>'+more+' more. Keep typing a name.</small>':'')||'<small>Nobody here goes by that name.</small>'
 }
 f.onkeydown=e=>{if(e.key==='Enter')$('mapMatches').firstElementChild?.click()}
 f.oninput();f.focus()
}
// Peek follows someone at random: more often a person you share an interest with, so there is
// a reason to say something, and sometimes anyone at all. Never a child.
function discover(){
 const w=world.contentWindow
 const candidates=other().concat(data.locals||[]).filter(p=>!p.fixed&&!p.original?.features?.little)
 const live=candidates.filter(p=>w.liveActivity?.(p.id))
 let pool=live.length?live:candidates
 if(!pool.length)return toast('No other avatars are out yet.')
 for(const id of lastFound)if(pool.length>1)pool=pool.filter(p=>p.id!==id)
 const members=pool.filter(p=>!p.local)
 if(members.length&&Math.random()<.5)pool=members
 const alike=pool.filter(p=>inCommon(p).length)
 if(alike.length&&Math.random()<.65)pool=alike
 const p=pool[Math.floor(Math.random()*pool.length)]
 if(w.followKey?.(p.id)){lastFound=[p.id,...lastFound].slice(0,8);$('scene').replaceChildren()}
 else toast('The town is still opening.')
}
// The Tea is gossip only: who opened a place, redesigns, pranks played on you and
// the town's songs. Messages, wassups and other people's gifts never appear here.
const teaDays=30*864e5
const clip=(v,n=84)=>{const one=String(v).replace(/\s+/g,' ').trim();return one.length<=n?one:one.slice(0,n).replace(/\s+\S*$/,'')+'…'}
// Today, Yesterday, then Dec 3. The year only shows once it's a different one.
function dayOf(at){
 const day=new Date(at),now=new Date(),gap=Math.round((new Date(now).setHours(0,0,0,0)-new Date(at).setHours(0,0,0,0))/864e5)
 return gap<1?'Today':gap===1?'Yesterday':day.toLocaleDateString(undefined,{month:'short',day:'numeric',...day.getFullYear()===now.getFullYear()?{}:{year:'numeric'}})
}
// Newest first, as plain words: the map draws them at the Gossip Girls' table, in with the
// make-believe (original/own-tea.js). Only what this member was already sent is in here.
function teaNews(){
 const items=[],recent=at=>at&&Date.now()-at<teaDays,add=(at,icon,line,act,id)=>{if(recent(at))items.push({at,icon,line,act,id})}
 // A child is never in the Tea, nor anyone you blocked.
 const told=p=>p&&!p.fixed&&!p.blocked&&!p.original?.features?.little
 for(const p of other().filter(told)){
  // Fitting out a new home is part of moving in. What changed on the same day is one line.
  const settled=(p.joined||0)+36e5,at={avatar:p.avatarAt,home:p.homeAt,room:p.roomAt}
  const left=Object.keys(at).filter(k=>recent(at[k])&&at[k]>settled).sort((a,b)=>at[b]-at[a])
  while(left.length){
   const first=left[0],same=left.filter(k=>at[first]-at[k]<432e5),has=k=>same.includes(k)
   left.splice(0,left.length,...left.filter(k=>!has(k)))
   // The tap goes where most of it shows: inside, then the house, then the person.
   const outside=['avatar','home'].filter(has).map(k=>k==='avatar'?'avatar':'house').join(' and ')
   const see=['room','home','avatar'].find(has)
   add(at[first],{avatar:'✨',home:'🎨',room:'🛋️'}[see],p.name+' '+[outside&&'redesigned their '+outside,has('room')&&(outside?'redecorated inside':'redecorated inside their home')].filter(Boolean).join(' and ')+'.',...{avatar:['follow',p.id],home:['teaPlay','home:'+p.id],room:['inside',p.id]}[see])
  }
 }
 for(const v of data.places){
  const p=by(v.owner)
  if(told(p))add(v.at,'🏗️',(p===me?'You':p.name)+' opened '+v.name+'.','play',v.id)
 }
 for(const e of data.events||[])if(e.type==='prank'&&told(by(e.from)))add(e.at,TownUI.item('prank',e.variant)[1],by(e.from).name+' got you with '+({ducks:'a duck parade',rain:'a rain cloud'}[e.variant]||'confetti')+'.','replay',e.id)
 const singer=id=>{const p=by(id)||neighbour(id);return told(p)?p:null}
 for(const s of data.songs||[]){const p=singer(s.artist);if(p)add(Date.parse(s.date+'T17:00:00Z'),'🎵',(p===me?'You':p.name)+' released a new song, “'+s.title+'”.','song',s.id)}
 const show=data.concert,star=show&&singer(show.lead)
 if(star)add(show.start,'🎸',(star===me?'You are':star.name+' is')+' playing “'+show.title+'” on the Green.','concert','')
 const count=new Map()
 return items.sort((a,b)=>b.at-a.at).filter(i=>{const k=i.act+i.line.split(' ',2).join(' '),n=count.get(k)||0;count.set(k,n+1);return n<2}).slice(0,30)
}
function showTea(){
 const w=world.contentWindow
 dialog.close();$('scene').replaceChildren()
 if(w?.openTea){
  // The whole map if it fits, or its top, where the list's Close is. The header covers what scrolls under it.
  const head=$('top')?.offsetHeight||0;world.style.scrollMarginTop=head+'px'
  world.scrollIntoView({block:world.offsetHeight>innerHeight-head?'start':'nearest'});return w.openTea()
 }
 // The map from before the original came over has no table.
 const news=teaNews()
 show('Get the tea',news.length?'<div class="teaList">'+news.map(n=>btn(n.act,'<span aria-hidden="true">'+esc(n.icon)+'</span><span class="grow">'+esc(n.line)+'</span>','teaLine',n.id)).join('')+'</div>':'<p>No news yet.</p>')
}
function playTea(key){
 const [kind,id]=key.split(':'),p=by(id)
 if(!p)return toast('That neighbour isn’t in town right now.')
 const line='Redesigned their house'
 visit(w=>{
  w.replayMoment?.(id,kind)
  $('scene').innerHTML='<div class="tile stack tight">'+header(esc(p.name),btn('done','Done'))+'<p class="prose">'+esc(line)+'</p><div class="row">'+btn('teaPlay','↻ Replay','',key)+btn('profile','View profile','',id)+'</div></div>'
 })
}
// The first walk into town ends beside your own avatar, with three things to try.
let arriving=false
function movingIn(){
 const box=$('arrival')
 box.className='movingIn';box.hidden=false
 box.innerHTML='<div class="center"><h1>Moving you in…</h1><p>Hanging your name on the door.</p><div class="loading" role="progressbar" aria-label="Opening the town"><i></i></div></div>'
 // If the map can't open, get out of the way so its own message shows.
 setTimeout(()=>{if(box.className==='movingIn')settleIn()},45000)
}
function arrived(w){
 // Wait for the first picture of town, then greet.
 if(!w.gameReady)return setTimeout(()=>{if(arriving&&me&&route==='town')arrived(w)},120)
 arriving=false
 const box=$('arrival')
 w.followKey?.(me.id)
 greeting(true)
 // Touching the map means they've started exploring.
 w.document.addEventListener('pointerdown',settleIn,{once:true})
 box.className='welcome';box.hidden=false
 box.innerHTML='<div class="tile stack tight">'+header('Welcome, '+esc(me.name.split(' ')[0])+'!',btn('settle','×','close'))+'<p>You got the keys! That’s you on the map, and your house is ready.</p><div class="row">'+btn('door','Visit my house','primary',me.id)+btn('mapSearch','Find a friend')+btn('meetList','Who to meet')+'</div></div>'
 box.querySelector('.close').setAttribute('aria-label','Dismiss welcome')
 ring(true);confetti()
}
// The welcome card sits where the map shows who you're following.
function greeting(on){const c=world.contentDocument?.getElementById('card');if(c)c.style.visibility=on?'hidden':''}
// On a phone the followed person's card sits under the map, so bring it into view.
function showFollowed(){if(innerWidth<=840)setTimeout(()=>{if(route==='town'&&!dialog.open)world.scrollIntoView({block:'end',behavior:reduced.matches?'auto':'smooth'})},700)}
// On a phone the whole town makes everyone a few pixels tall. Open close enough to see what
// people are doing and to tap them: on your own character, or on the Green for someone
// looking around. "← Town" shows everything again. Computers open on the whole town.
let openedClose=false,openingSelf=false
function openClose(own){
 const w=world.contentWindow
 if(openedClose||innerWidth>840||!w||(own?route!=='town':!looking))return
 if(!w.gameReady)return setTimeout(()=>openClose(own),150)
 if(arriving||$('arrival')?.hidden===false||desired||meetingId||dialog.open)return
 openedClose=true
 // Already somewhere: a link to a person or place got there first.
 if(w.homeOpen?.()||w.document.getElementById('back')?.checkVisibility())return
 if(own&&me){
  openingSelf=true
  const chosen=()=>{openingSelf=false;for(const d of [document,w.document])d.removeEventListener('pointerdown',chosen,true)}
  for(const d of [document,w.document])d.addEventListener('pointerdown',chosen,true)
  if(w.followKey?.(me.id))return
  chosen()
 }
 w.document.getElementById('east')?.click()
}
// On a phone, Map controls open under the map, below the edge of the screen.
function showControls(){
 const d=world.contentDocument
 for(const el of d?.querySelectorAll('details')||[])if(!el.dataset.shown){el.dataset.shown=1;el.addEventListener('toggle',()=>{if(el.open&&innerWidth<=840)setTimeout(()=>{fitMap();world.scrollIntoView({block:'end',behavior:reduced.matches?'auto':'smooth'})},60)})}
 d?.addEventListener('pointerdown',()=>{if(Date.now()-noticeAt>900&&$('notice')?.textContent){clearTimeout(timer);$('notice').textContent=''}},true)
}
function settleIn(){$('arrival').hidden=true;$('arrival').replaceChildren();greeting(false)}
function townReady(){
 world.contentWindow.mapTool=key=>perform(()=>act(key))
 const w=world.contentWindow
 wireSound(w.document)
 if(!w.castReady)return
 // Opening on your own character isn't choosing someone, so the suggestion under the map stays.
 w.onSelection=visible=>{$('nearby').classList.toggle('hasPerson',visible&&!openingSelf)}
 openClose(true)
 w.chatAbout=chatAbout
 w.teaNews=()=>me?teaNews():[]
 w.teaOpen=(a,id)=>perform(()=>act(a,id))
 w.recordMoment=async(id,kind)=>{
  if(!me||!by(id)||route!=='town'||pending)return
  const self=me.id
  try{
   const res=await fetch('/api',{method:'POST',headers:{...seatHeader(),'Content-Type':'application/json'},body:JSON.stringify({op:'moment',to:id,kind,viewer:self})})
   if(res.ok){const result=await res.json();if(me?.id===self&&result.me===self)data.moments=result.moments}
  }catch{}
 }
 w.actOnResident=id=>{
  const p=by(id)
  if(!p)return openPerson(id)
  if(p===me)return show('My avatar',btn('meetList','See who to meet','primary')+editBtn('avatar','Edit avatar')+editBtn('house','Edit house')+btn('door','Visit my house','',p.id))
  openPerson(id)
 }
 w.onDoor=id=>{if(by(id))house(id);else if(neighbour(id))neighbourHouse(neighbour(id));else if(id?.startsWith?.('local-'))toast('Nobody’s home right now.');else venue(id)}
 // Inside a home the map keeps the whole screen, so nothing is open underneath it.
 w.onInside=()=>$('scene').replaceChildren()
 w.onDecorated=houseReturn
 w.onRoomSave=async room=>{try{await api({op:'room',room});toast('Home saved');return true}catch(e){error(e);return false}}
 w.faceStyle=nearer
 w.onPortrait=(id,url)=>{for(const el of document.querySelectorAll('[data-face="'+CSS.escape(id)+'"]')){const img=document.createElement('img');img.className='face';img.alt='';img.src=url;el.replaceWith(img)}}
 w.onDistrictChange=hereNow
 w.namedTown=!!data.localsRev
 w.onHomeGift=()=>perform(()=>act('open'))
 w.onViewProfile=openPerson
 w.residentCard=id=>{
  const p=by(id)||neighbour(id);cardShown=id
  return residentCard(p,me,{shared:me?inCommon(p):[],alike:window.alike,icon:withIcon})
 }
 w.impact=()=>ring(true)
 w.cardAction=(id,action)=>perform(()=>act(action,id))
 w.canWassup=id=>canWassup(by(id)||neighbour(id))
 w.sceneEnded=()=>{meetingId=null;$('scene').innerHTML=''}
 Promise.resolve(fillTown(w)).then(()=>{
 if(arriving&&route==='town')arrived(w)
 for(const el of document.querySelectorAll('[data-face]')){const url=w.residentPortrait?.(el.dataset.face);if(url)w.onPortrait(el.dataset.face,url)}
 if(route==='contacts'&&$('results'))refreshHomies?.()
 if(route.startsWith('person/'))for(const el of main.querySelectorAll('[data-scene]')){const p=by(el.dataset.scene);if(p)el.innerHTML=homeScene(p)}
 if(meetingId)meetingCard()
 if(desired){
  const action=desired;desired=null;action(w)
 }
 })
}
function visit(action){desired=action;go('town')}
// On small screens the controls unfold below the map, within the page scroll.
function fitMap(){
 const doc=world.contentDocument,main=doc.querySelector('main'),tools=doc.getElementById('tools')
 if(!main||!tools)return
 const fit=()=>world.style.setProperty('--map-height',Math.ceil(Math.max(
  main.offsetHeight,tools.parentElement.open?tools.getBoundingClientRect().bottom+8:0
 ))+'px')
 const portrait=()=>{
  // An upright tablet gets the same tall map as a phone. Without it the map sized itself from
  // its own height and shrank to a strip less than half the screen wide.
  const tall=innerWidth<=840&&innerHeight>innerWidth&&!$('scene').childElementCount
  doc.documentElement.style.setProperty('--portrait-height',tall?Math.max(innerWidth/1.5,Math.min(innerWidth*1.65,innerHeight-(me?236:150)))+'px':'auto')
  fit()
 }
 portrait()
 new MutationObserver(portrait).observe($('scene'),{childList:true})
 window.addEventListener('resize',portrait)
 const observer=new ResizeObserver(fit)
 observer.observe(main)
 observer.observe(tools)
 tools.parentElement.addEventListener('toggle',fit)
 fit()
}
function village(){
 const w=world.contentWindow
 w.nightRest=false
 $('nearby').innerHTML=meetPeople(true)||row(me,'Personalise your profile')
 $('village').classList.remove('warming')
 if(arriving)movingIn()
 if(!startMap())townReady()
 // Back from someone's profile in the middle of a visit: carry on with it.
 if(meetingId)meetingCard()
}
function startMap(){
 if(world.getAttribute('src'))return false
 world.onload=()=>{if(route!=='town')world.contentWindow.nightRest=true;fitMap();showControls();world.contentWindow.onCastReady=townReady;townReady()}
 world.src='/map.html'
 return true
}
// A profile opened directly still needs the town to draw its avatar and house.
// It gets ready off screen, then rests until someone goes to the map.
function warmMap(){
 if(world.getAttribute('src'))return
 $('village').classList.add('warming')
 startMap()
}
function dreamsHere(){
 const list=people.filter(p=>p.dream).slice(0,12)
 return list.map(p=>btn('profile',face(p)+'<span class="grow">'+esc(clip(p.dream,120))+'<small>'+esc(p===me?'Your dream':p.name)+'</small></span>','person',p.id)).join('')||'<p>No dreams shared yet. Add yours and it will glow here.</p>'+editBtn('dream')
}
// Who happens to be in this part of town right now.
function hereNow(k){
 const scene=$('scene'),mine=scene.firstElementChild?.dataset.area
 if(k<0||route!=='town'){if(mine!=null)scene.replaceChildren();return}
 const list=(world.contentWindow.whoIsThere?.(k)||[]).map(id=>by(id)||neighbour(id)).filter(Boolean).slice(0,8)
 if(!list.length||scene.childElementCount&&mine==null)return
 scene.innerHTML='<div class="tile stack tight" data-area="'+k+'">'+header('Here now',btn('done','Done'))+'<div class="row">'+list.map(p=>btn('follow',face(p)+esc(p.name),'doorPerson',p.id)).join('')+'</div></div>'
}
function venue(id){
 const v=data.places.find(p=>p.id===id)
 if(!v)return
 $('scene').innerHTML='<div class="tile stack tight">'+header(esc(v.name),btn('done','Done'))+'<p>'+esc(v.about)+'</p>'+(v.id==='dream-meadow'?dreamsHere():'')+'<div class="row">'+btn('play',esc(v.action),'primary',v.id)+(v.owner===me.id?btn('remove','Remove place','warn',id):'')+'</div></div>'
}
function house(id){
 const p=by(id)
 $('scene').innerHTML='<div class="tile stack tight">'+header(esc(houseName(p)),btn('done','Done'))+
 (p.letter?'<small>✉ Unread letter at the door</small>':'')+(p.service?'<p>'+esc(p.service)+'</p>':'')+(links(p,'House')?'<details class="fold"><summary>House links</summary>'+links(p,'House')+'</details>':'')+'<div class="row">'+btn('profile',face(p)+esc(p.name),'doorPerson',p.id)+btn('inside','Look inside','primary',p.id)+btn('profile','View profile','',p.id)+btn('follow','Find on map','',p.id)+(p===me?editBtn('house','Edit house')+(p.gift?btn('open','🎁 Unwrap','primary'):''):(canWassup(p)?reachOut(p,''):'')+(p.gift?'<small>🎁 Gift waiting at the door</small>':btn('gift','🎁 Leave a gift','primary',id)))+'</div></div>'
}
function meet(p,mode,variant){
 visit(w=>{
  w.meetUp(p.id,mode,variant)
  {
   meetingId=p.id
   meetingCard()
   $('scene').querySelector('h2').focus({preventScroll:true})
  }
  if(mode==='prank'){
   $('scene').querySelector('.meetPlay').insertAdjacentHTML('afterend',btn('again','Replay','',p.id))
   $('scene').querySelector('[data-act=again]').dataset.variant=variant
  }
 })
}
function meetingCard(){
 const p=by(meetingId)
 if(!p)return world.contentWindow.goHome()
 const shared=common(p)
 const extra=p.tags.filter(t=>!shared.includes(t))
 const card='<section class="tile stack meeting">'+
  '<div class="meetHead">'+btn('profile',face(p)+'<span class="htSr">Open profile for '+esc(p.name)+'</span>','portraitButton',p.id)+'<div><h2 tabindex="-1">'+btn('profile',esc(p.name),'personTitle',p.id)+'</h2><small>Meeting on the Green</small></div>'+btn('done','Done')+'</div>'+
  '<div class="meetBio">'+(shared.length?TownUI.interests(shared,4,'In common with you'):TownUI.interests(extra,4,'Interests'))+
  (p.bio?'<p class="prose">'+esc(p.bio)+'</p>':'')+
  (p.dream?'<p class="prose"><b>Working towards</b> '+esc(p.dream)+'</p>':'')+
  '<button type="button" class="expandProfile" aria-expanded="false" aria-controls="meetDetails" data-act="expandProfile">View profile</button>'+
  '<div id="meetDetails" class="stack tight" hidden>'+tags(p)+
  (p.news?'<p class="prose">'+esc(p.news)+'</p>':'')+
  '<p class="prose">'+esc([p.service,p.extra].filter(Boolean).join(' · '))+'</p><div class="row">'+links(p,'Profile')+btn('follow','Follow around town','',p.id)+'</div></div></div>'+
  '<div class="meetPlay">'+btn('waveTogether','<span aria-hidden="true">👋</span> Wave','',p.id)+btn('gift','<span aria-hidden="true">🎁</span> Gift','',p.id)+btn('prank','<span aria-hidden="true">🎉</span> Prank','',p.id)+'</div>'+
  '<div class="meetReal"><strong>'+(p.talk==='received'?firstName(p)+' said wassup':'Reach '+firstName(p)+' for real')+'</strong><div class="row" role="status">'+reachOut(p)+'</div></div></section>'
 const scene=$('scene')
 // Keep keyboard focus when an unrelated poll updates the town.
 if(scene.firstChild?.meetingMarkup===card&&scene.firstChild.resident===p.id)return
 const same=scene.firstChild?.resident===p.id
 const expanded=same&&$('meetDetails')&&!$('meetDetails').hidden
 scene.innerHTML=card
 scene.firstChild.meetingMarkup=card
 scene.firstChild.resident=p.id
 if(expanded)expandProfile()
}
function expandProfile(){
 const details=$('meetDetails')
 if(!details)return
 const button=$('scene').querySelector('[data-act=expandProfile]')
 details.hidden=!details.hidden
 button.setAttribute('aria-expanded',String(!details.hidden))
 button.textContent=details.hidden?'View profile':'Less'
 if(!details.hidden)button.scrollIntoView({block:'nearest'})
}
function reason(p){
 return later(p,'reason',TownUI.interests(inCommon(p)))
}
// Everything two friends sent each other, oldest first. Always plain text.
const threadMark={wassup:'👋',gift:'🎁',prank:'🎉',doorNote:'🚪'},threadName={wassup:'Wassup',gift:'With a present',prank:'With a prank',doorNote:'Left at the door'}
function threadView(p){
 return '<div class="thread" role="log" aria-label="Messages with '+esc(p.name)+'">'+(p.thread||[]).map(m=>'<div class="'+(m.from===me.id?'mine':'theirs')+'"><span class="htSr">'+(m.from===me.id?'You':esc(p.name))+': </span>'+(m.kind&&threadMark[m.kind]?'<small><span aria-hidden="true">'+threadMark[m.kind]+'</span> '+threadName[m.kind]+'</small>':'')+(m.body?'<span>'+esc(m.body)+'</span>':'')+'</div>').join('')+'</div>'
}
const firstName=p=>esc(p.name.split(' ')[0])
// The one button for reaching someone. Nobody has to say yes first.
// Someone who hasn't joined gets the button too, but never a child.
const canWassup=p=>!!p&&p!==me&&!p.fixed&&!p.original?.features?.little
function reachOut(p,back='primary'){
 if(p.blocked)return btn('unblock','Unblock '+firstName(p),'',p.id)
 if(p.talk==='received')return btn('wassup','Say wassup back','primary',p.id)
 if(p.talk==='sent')return btn('conversation','Message',back,p.id)
 return btn('wassup','Say wassup','primary',p.id)
}
function sayWassup(p){
 const again=p.talk==='received'
 show('Say wassup '+(again?'back ':'')+'to '+firstName(p),form((again&&p.thread?.length?threadView(p):'<div class="peek">'+face(p)+'<div class="grow">'+(TownUI.interests(inCommon(p))||'<p class="muted">Your avatar walks over to theirs.</p>')+'</div></div>')+
  area('body','Add a message (optional)','',240)+'<small>It lands in '+firstName(p)+'’s Inbox. They can write back if they want to.</small>'+submit(again?'Say wassup back':'Say wassup'),'wassup'))
 dialog.querySelector('form').dataset.id=p.id
 const list=dialog.querySelector('.thread');if(list)list.scrollTop=list.scrollHeight
}
// Acted out on the Green: your avatar walks over to theirs and says it.
function actWassup(p,words){
 dialog.close()
 visit(w=>{
  meetingId=null;w.meetUp(p.id,'wassup')
  $('scene').innerHTML='<div class="tile stack tight" role="status">'+header(p.local?'Only '+firstName(p)+'’s avatar heard that':'You said wassup to '+firstName(p),btn('done','Done'))+
   (p.local?'<p>'+esc(p.name)+' hasn’t joined yet, so a wassup can’t reach them. Once they join, you can say it for real.</p>':'<p>It’s in their Inbox now.</p>'+(words?'<p class="prose">“'+esc(words)+'”</p>':''))+
   (data.practice&&!p.local?btn('seat','Respond as '+esc(p.name),'primary',p.id):'')+'</div>'
 })
}
// Someone who hasn't joined yet has a page too, with only what the map already shows.
// One card per group of details. Empty groups and empty cards don't show.
// A profile is one sheet with a line for each kind of detail. Its edit button covers
// the whole line, so anywhere on it opens the editor. Links inside still work.
const chips=list=>'<p class="prose dots">'+list.map(c=>'<span>'+esc(c)+'</span>').join(' ')+'</p>'
const line=(label,body,action='',c='')=>body||action?'<section class="line '+c+'"><h2>'+label+'</h2><div class="lineBody stack tight">'+(body||'')+'</div>'+action+'</section>':''
const lineEdit=(key,on,full)=>'<button type="button" class="lineEdit" data-act="edit" data-id="'+key+'" aria-label="'+full+'">'+(on?'Edit':'Add')+'</button>'
const sheet=lines=>{const on=lines.filter(Boolean).join('');return on&&'<div class="sheet">'+on+'</div>'}
function neighbourProfile(p){
 wrap('<div class="row">'+backButton()+'</div>'+
 '<section class="hero homieHero">'+portraitScene(p,'')+'<div class="stack"><div class="nameBox">'+bigName(p)+'</div>'+(p.work?.length?'<p class="prose">'+p.work.map(esc).join(' · ')+'</p>':'')+(p.places?.length?'<p class="prose">Lives in '+esc(p.places.join(', '))+'</p>':'')+(p.from?.length?'<p class="prose">From '+esc(p.from[0])+'</p>':'')+reason(p)+'<div class="row">'+(canWassup(p)?btn('wassup','Say wassup','primary',p.id):'')+btn('follow','Find on map',canWassup(p)?'':'primary',p.id)+btn('door','<span aria-hidden="true">⌂</span> Visit home','',p.id)+mine(p)+'</div></div></section>'+
 sheet([p.bio&&line('About','<p class="prose">'+esc(p.bio)+'</p>'),!p.local&&p.qualities?.length&&line('Personality',chips(p.qualities)),
  p.tags.length&&line('Interests',tags(p)),p.spirit?.length&&line('Spirituality',chips(p.spirit)),p.offers?.length&&line('Good at',chips(p.offers)),
  p.orgs?.length&&line('Work and school',chips(p.orgs)),p.projects?.length&&line('Projects',chips(p.projects)),p.communities?.length&&line('Communities',chips(p.communities)),p.web?.length&&line('Links','<div class="row">'+p.web.map(l=>'<a class="btn" target="_blank" rel="noopener noreferrer nofollow" title="'+esc(l.url)+'" href="'+esc(l.url)+'">'+esc(l.label)+' ↗</a>').join('')+'</div>'),
 p.know||p.local&&p.qualities?.length?'<section class="line wide"><details class="fold plain"><summary>How your host knows '+esc(p.name.split(' ')[0])+'</summary>'+(p.know?'<p class="prose">'+esc(p.know)+'</p>':'')+(q=>q.length?'<p class="prose" style="margin-top:8px">Your host’s take: '+q.map(esc).join(' · ')+'</p>':'')(p.local?(p.qualities||[]).filter(w=>!String(p.know||'').toLowerCase().includes(w.toLowerCase())):[])+'</details></section>':'',
 p.photo&&p.homePic?line('Home','<img class="homePic" alt="" src="'+esc(p.homePic)+'">'):'']),true)
 main.firstElementChild.classList.add('homiePage')
}
function profile(p){
 if(!p){
  history.replaceState(null,'','#contacts');render()
  return toast('That page isn’t in town any more. Here’s everyone who is.')
 }
 if(p.local)return neighbourProfile(p)
 const self=p===me, matches=groupMatches(p), web=links(p,'Profile')
 warmMap()
 wrap('<div class="between">'+backButton()+(self?'<div class="row">'+(data.canClaim?btn('claimSearch','Find my character','ghost'):'')+btn('edit','Edit profile','primary','bio')+'</div>':'')+'</div>'+
 '<section class="hero homieHero '+p.theme.toLowerCase()+'"><div class="stack tight"><div data-scene="'+esc(p.id)+'">'+homeScene(p)+'</div><div class="row homeActions">'+(self?editBtn('avatar','Edit avatar')+editBtn('house','Edit house'):'')+btn('door','<span aria-hidden="true">⌂</span> '+(self?'Visit':p.house?esc(p.house):'Visit home'),self?'ghost':'',p.id)+'</div></div>'+
 '<div class="stack"><div class="row'+(self||p.photo?'':' plainFace')+'">'+face(p)+'<div class="grow nameBox">'+bigName(p)+esc([p.status,p.dating?'Open to dates':''].filter(Boolean).join(' · '))+'</div></div>'+(p.bio?'<p class="prose">'+esc(p.bio)+'</p>':'')+(p.talk==='received'?'<div class="tile"><strong>'+firstName(p)+' said wassup</strong>'+(q=>q?'<p class="prose">“'+esc(q)+'”</p>':'')(p.thread?.findLast(m=>m.from===p.id)?.body)+'</div>':'')+reason(p)+(self?'':p.blocked?'<div class="tile between"><span>You blocked '+firstName(p)+'. Neither of you can reach the other here.</span>'+reachOut(p)+'</div>':'<div class="row reach">'+reachOut(p)+btn('gift','🎁 Gift','',p.id)+btn('prank','🎉 Prank','',p.id)+'</div>')+'</div></section>'+
 (self?'':'<div class="deeds"><h2 class="phoneOnly">In town</h2><div class="row">'+btn('meet','Meet on the Green','primary',p.id)+'</div><div class="row">'+(p.blocked||p.talk==='sent'?'':btn('conversation','Message','ghost',p.id))+btn('follow','Find on map','ghost',p.id)+(p.blocked?'':btn('intro','Introduce someone','ghost',p.id)+btn('block','Block','ghost',p.id))+'</div></div>')+
 sheet([
  p.news||self?line('Latest news',p.news&&'<p class="prose">'+esc(p.news)+'</p>',self?lineEdit('news',p.news,p.news?'Update':'Post an update'):'','late'):'',
  p.dream||self?line('Dreams',p.dream&&'<div class="wish">'+TownUI.observatory(5)+'<p class="big prose">'+esc(p.dream)+'</p></div>',self?lineEdit('dream',p.dream,p.dream?'Edit dream':'Add a dream'):''):'',
  p.seeking?.length||self?line('Looking for',p.seeking?.length?seekingTags(p):'',self?lineEdit('seeking',p.seeking?.length,p.seeking?.length?'Edit looking for':'Add what you’re looking for'):''):'',
  p.tags.length||self?line('Interests',p.tags.length?tags(p):'',self?lineEdit('tags',p.tags.length,p.tags.length?'Edit interests':'Add interests'):''):'',
  homeSection(p),
  web||self?line('Links',web?'<div class="row">'+web+'</div>':p.links.length?'<p>These only show at your house.</p>':'',self?lineEdit('links',p.links.length,p.links.length?'Edit links':'Add links'):''):'',
  p.extra?line('Also','<p class="prose">'+esc(p.extra)+'</p>','','late'):'',
  !self&&matches?line('Shares interests with',matches,'','late'):'',
  self?'<section class="line wide"><details class="fold plain"><summary>Settings</summary><div class="row">'+editBtn('page','Page colours')+editBtn('dates','Open to dates')+(data.emailPilot?btn('prefs',data.phoneSignIn?'Alerts':'Email alerts'):data.pilot?'':btn('prefs','Text alerts'))+btn('sound','Sound '+(sound?'on':'off'))+btn('logout','Sign out')+'</div></details></section>':''
 ]),true)
 if(!self)main.firstElementChild.classList.add('homiePage')
}
let refreshHomies
// Each says what it does through its first choice, so its name is only read aloud.
const bareSelect=(name,label,list,v)=>select(name,label,list,v).replace('<label>'+label,'<label><span class="htSr">'+label+'</span>')
let contactQuery='',contactCategory='',contactDetail='',contactSort='name'
function contacts(){
 // Everyone in town is listed, joined or not.
 const profiles=other().concat(waitingPeople()).map(person=>({person,groups:passionGroups(person)}))
 const categories=new Map()
 for(const {groups} of profiles)for(const group of groups){
  const key=normPassion(group.name)
  if(!categories.has(key))categories.set(key,{name:menuEntry(group.name)?.name||group.name,details:new Map()})
  for(const detail of group.details)categories.get(key).details.set(normPassion(detail),detail)
 }
 const choices=entries=>[...entries].sort((a,b)=>comparePassions(a[1],b[1]))
 if(!categories.has(contactCategory))contactCategory=''
 wrap('<div class="between"><h1>Homies</h1>'+btn('go','Updates','','gather')+'</div>'+meetPeople()+'<div class="between"><h2>Everyone</h2>'+btn('introStart','Connect two friends')+'</div><input id="search" type="search" aria-label="Find a friend" placeholder="Search names, interests or services">'+
  '<div class="homieFilters">'+bareSelect('homieCategory','Interest category',[['','All interests'],...choices([...categories].map(([key,entry])=>[key,entry.name]))],contactCategory)+
  '<div id="homieDetail"></div>'+bareSelect('homieSort','Sort by',[['name','Name A–Z'],['interest','Interest A–Z']],contactSort)+'</div><small id="homieCount" role="status"></small><div id="results" class="homieCards"></div>')
 const search=$('search'),category=main.querySelector('[name=homieCategory]'),sort=main.querySelector('[name=homieSort]'),detail=$('homieDetail')
 search.value=contactQuery
 const update=()=>{
  contactQuery=search.value
  const q=contactQuery.trim().toLowerCase()
  const plain=foldedName(q),results=[]
  for(const {person,groups} of profiles){
   const group=groups.find(g=>normPassion(g.name)===contactCategory)
   if(contactCategory&&!group||contactDetail&&!group?.details.some(d=>normPassion(d)===contactDetail))continue
   if(![person.name,person.service,houseName(person),...(person.work||[]),...(person.offers||[]),...person.tags,...groups.flatMap(g=>[g.name,...g.details])].some(v=>v&&(v.toLowerCase().includes(q)||plain&&foldedName(v).includes(plain))))continue
   const topics=(group?group.details.length?group.details:[group.name]:groups.map(g=>g.name)).slice().sort(comparePassions)
   const interest=contactDetail?categories.get(contactCategory).details.get(contactDetail):topics[0]
   results.push({person,interest,context:contactDetail?interest:group?topics.join(' · '):interest})
  }
  results.sort((a,b)=>(contactSort==='interest'?(Number(!a.interest)-Number(!b.interest)||comparePassions(a.interest||'',b.interest||'')):0)||comparePassions(a.person.name,b.person.name))
  $('homieCount').textContent=results.length===1?'1 homie':results.length+' homies'
  $('results').innerHTML=results.map(({person:p,context})=>homieCard(p,contactCategory||contactSort==='interest'?context:p.work?.slice(0,2).join(' · ')||p.service||p.status||'')).join('')||'<div class="tile stack tight empty"><h3>Nobody matches that</h3><p>Try a shorter word, or a different interest.</p><div class="row">'+btn('clearSearch','Show everyone')+'</div></div>'
 }
 function showDetails(){
  const options=categories.get(contactCategory)?.details
  if(!options?.has(contactDetail))contactDetail=''
  detail.hidden=!options?.size
  detail.innerHTML=detail.hidden?'':bareSelect('homieTopic','Specific interest',[['','All in this category'],...choices(options)],contactDetail)
  if(!detail.hidden)detail.querySelector('select').onchange=e=>{contactDetail=e.target.value;update()}
 }
 category.onchange=()=>{contactCategory=category.value;contactDetail='';showDetails();update()}
 sort.onchange=()=>{contactSort=sort.value;update()}
 search.oninput=update
 refreshHomies=update
 showDetails();update()
}
function gather(){
 wrap('<div class="between">'+backButton()+btn('dates','Open to dates')+'</div>'+
 '<div class="between"><h1>Updates</h1>'+editBtn('news','Post an update')+'</div>'+'<div class="grid">'+(people.filter(p=>p.news).sort((a,b)=>b.updated-a.updated).map(p=>row(p,p.news)).join('')||'<div class="tile stack tight empty"><h3>No news yet</h3><p>Moved, launched something, looking for a flatmate? Yours can be the first.</p></div>')+'</div>'+header('Dreams you could help with')+'<div class="grid">'+(other().filter(p=>p.dream).map(p=>row(p,p.dream)).join('')||'<div class="tile stack tight empty"><h3>No dreams shared yet</h3><p>When friends say what they’re working towards, you’ll see it here.</p>'+(me.dream?'':'<div class="row">'+editBtn('dream','Share your dream')+'</div>')+'</div>')+'</div>')
}
const alertNames={chat:'Messages',talk:'Someone says wassup',intro:'Introductions',gift:'Presents',prank:'Pranks',life:'Spontaneous avatar adventures'}
function inbox(){
 // The way to answer sits on the newest thing each friend sent, so there is one button to look for.
 const newest=new Set(),answers=e=>['wassup','talk','match','chat','doorNote','help'].includes(e.type)||['gift','prank'].includes(e.type)&&e.body&&data.parcel?.id!==e.id
 for(const e of data.events)if(answers(e)&&![...newest].some(n=>n.from===e.from))newest.add(e)
 const letters=data.events.map(e=>{
  const p=by(e.from),q=by(e.other)
  if(!p)return ''
  // Something your avatar did with a friend's: what, with whom, and a way to say hi.
  if(e.type==='life')return canWassup(q)&&!q.blocked?'<section class="letter">'+btn('profile',face(q)+'<span class="grow"><b>'+esc(e.body)+' with '+esc(q.name)+'</b><small>Your avatars · '+dayOf(e.at)+'</small></span>','letterWho',q.id)+'<div class="row">'+reachOut(q)+'</div></section>':''
  const says=e.type==='wassup'||e.type==='talk'
  const title={wassup:'',talk:'',chat:'Sent you a message',doorNote:'Left a message at your door',match:'You both said yes',prank:TownUI.item('prank',e.variant)[2]+' prank',gift:'Left you a present',intro:'Suggested an introduction',help:e.variant==='ask'?'Asked for something':'Offered help'}[e.type]
  const words=e.type==='gift'?(data.parcel?.id===e.id?'At your door':giftInfo(e.variant).name+' · Opened'+(e.body?' · “'+e.body+'”':'')):e.body
  const actions=(e.type==='intro'?q?reachOut(q):'':newest.has(e)?p.talk==='received'?reachOut(p):btn('conversation','Write back','primary',p.id):'')+(e.type==='gift'&&data.parcel?.id!==e.id?btn('reopenGift','View gift','',e.id):'')+(e.type==='prank'?btn('replay','Play prank','',e.id):'')
  return '<section class="letter">'+btn('profile',face(p)+'<span class="grow"><b>'+esc(p.name)+(says?' says wassup'+(e.variant==='back'?' back':''):'')+'</b><small>'+(title?title+' · ':'')+dayOf(e.at)+'</small>'+(words?'<span class="words">'+esc(words)+'</span>':'')+'</span>','letterWho',p.id)+(q?row(q):'')+(actions?'<div class="row">'+actions+'</div>':'')+'</section>'
 }).join('')
 wrap('<div class="between"><h1>Inbox</h1><div class="row">'+btn('go','Avatar activity','','activity')+(data.emailPilot?btn('prefs',data.phoneSignIn?'Alerts':'Email alerts'):data.pilot?'':btn('prefs','Text alerts'))+'</div></div>'+
 (me.gift?btn('door','🎁 A present is waiting at home','gold',me.id):'')+
 (letters?'<div class="sheet letters">'+letters+'</div>':'<div class="tile stack tight empty"><h3>Nothing here yet</h3><p>Wassups, messages and gifts from friends arrive here.</p><div class="row">'+btn('meetList','See who to meet','primary')+btn('go','See everyone','','contacts')+'</div></div>'),true)
 if(data.events.some(e=>e.at>data.lastSeen))api({op:'seen'}).then(nav).catch(error)
}
const pageNames={town:'',contacts:'Homies',gather:'Updates',inbox:'Inbox',activity:'Avatar activity'}
let shownRoute
// Redrawing a page must not throw keyboard and screen reader users back to the top.
function keepPlace(before){
 const who=route.startsWith('person/')&&(by(route.slice(7))||neighbour(route.slice(7)))?.name
 document.title=(who||pageNames[route]?(who||pageNames[route])+' · ':'')+'Homies Town'
 const moved=shownRoute!==undefined&&shownRoute!==route
 shownRoute=route
 if(document.activeElement!==document.body||!before)return
 const same=before.act&&[...document.querySelectorAll('[data-act="'+before.act+'"]')].find(e=>e.dataset.id===before.id&&e.checkVisibility())
 if(same)same.focus({preventScroll:true})
 else if(moved&&route!=='town')main.focus({preventScroll:true})
}
function render(){
 clearTimeout(timer);$('notice').textContent='';park();dialog.close()
 const spot=document.activeElement,before={act:spot?.dataset?.act,id:spot?.dataset?.id}
 drawPage()
 if(me?.name)keepPlace(before);else document.title='Homies Town'
}
function drawPage(){
 route=location.hash.slice(1)||'town'
 if(!['town','contacts','gather','inbox','activity'].includes(route)&&!/^person\/[^/]+$/.test(route)){
  route='town';history.replaceState(null,'','#town')
 }
 if(!arriving)settleIn()
 $('village').hidden=true;topBar.hidden=true;main.innerHTML=''
 if(!me)return looking?lookTown():login()
 noteWay()
 if(!me.name){
  if(resumeJoining())return
  characterChoice=''
  step=0;editMode='avatar';draft=structuredClone(me)
  if(data.welcome){draft.name=data.welcome.name;draft.tags=data.welcome.tags;draft.house='';Object.assign(draft.style,data.welcome.style)}
  claimQuery=''
  data.canClaim?claimSearch():onboarding()
  return joinedBefore()
 }
 if((data.askAlerts?.when==='first'||ask?.when==='first')&&!askedNow)return askAlerts()
 nav();scrollTo(0,0)
 if(route!=='town'&&world.contentWindow){$('scene').replaceChildren();world.contentWindow.nightRest=true;if(!(cameFrom==='town'&&route.startsWith('person/')))world.contentWindow.goHome?.()}
 if(!route.startsWith('person/'))cameFrom=''
 if(route==='town'){$('village').hidden=false;return village()}
 if(route.startsWith('person/'))return profile(by(route.slice(7))||neighbour(route.slice(7)))
 ;({contacts,gather,inbox,activity:journal}[route]||contacts)()
}
function personSelect(skip){
 return select('other','Choose a friend',[['','Choose someone…'],...other().filter(p=>p.id!==skip).map(p=>[p.id,p.name])]).replace('<select ','<select required ')
}
function connect(id){
 if(other().length<2)throw Error('You need two friends in town for an introduction.')
 show('Introduce '+esc(by(id).name),form(personSelect(id)+area('body','What might they have in common?','',220)+'<small>Both get a suggestion. They decide whether to connect.</small>'+submit('Suggest an introduction'),'intro'))
 dialog.querySelector('form').dataset.id=id
}
function prefs(){
 if(data.phoneSignIn)return alerts()
 if(data.emailPilot)return show('Email alerts',form('<p>Choose what reaches your email inbox. Messages stay in town.</p>'+['gift','intro','talk','chat'].map(k=>check(k,alertNames[k],data.prefs[k])).join('')+submit('Save preferences'),'prefs'))
 if(data.practice)return show('Test alerts','<p>Sign in again to change delivery for both sides of an introduction. Other alerts stay in the app during this test.</p>'+btn('logout','Sign out'))

 show('Text alerts',form((data.demo?'<p>Try your preferences here. This demo sends no texts.</p>':'<p>Choose optional texts. Everything also lands in your inbox.</p>')+'<div>'+Object.entries(alertNames).map(([k,t])=>check(k,t,data.prefs[k])).join('')+'</div><small>Texts include a profile link, never what a message says. Optional, recurring texts. Frequency varies. Message and data rates may apply. Reply STOP to opt out.</small>'+submit('Save preferences'),'prefs'))
}
async function finish(){
 try{await api({op:'profile',profile:draft,emailAlerts:emailAlerts&&!data.phoneSignIn,character:characterChoice})}
 catch(e){
  if(e.status===401)throw Error('Your sign-in ended. Reload this page to sign in again. What you made so far is kept.')
  // Someone else finished first. Drop the borrowed look, keep everything typed.
  if(e.status!==409||!characterChoice)throw e
  const {tags,passions}=draft
  draft={...structuredClone(me),tags,passions}
  characterChoice='';step=0
  if(data.canClaim)claimSearch();else onboarding()
  error(e);return
 }
 arriving=true;forgetJoining()
 if(data.groupPilot){history.replaceState(null,'','#town');render()}else if(location.hash&&location.hash!=='#town')render();else go('town')
}
function readName(f){emailAlerts=!!f.emailAlerts;draft.name=f.name.trim();if(!draft.name)throw Error('Choose a name.')}
async function askCode(email){
 try{mailTicket=await api({op:'mailCode',invite:groupKey,email})}
 catch(e){
  if(e.status!==403||!groupKey)throw e
  // Links never expire. If the town's link was ever replaced, or this one was cut
  // short in a chat, people who live here still sign in as usual.
  groupKey=undefined;sessionStorage.removeItem('groupLink')
  mailTicket=await api({op:'mailCode',email})
 }
}
async function send(formNode){
 const f=Object.fromEntries(new FormData(formNode)),job=formNode.dataset.form
 if(job.startsWith('phone'))return phoneSend(job,f)
 if(job==='mailCode'){
  const email=f.email.trim()
  await askCode(email)
  groupEmail=lastEmail=email
  rememberCode(email)
  return login()
 }
 if(job==='mailLogin'){
  try{await api({op:'join',invite:groupKey,email:groupEmail,code:f.code,ticket:mailTicket})}
  catch(e){
   if(e.status!==403)throw e
   // The code from the text they asked for earlier.
   const t=spareFor('text'),sorry=Error('That code didn’t work. Check it, or send a new one.')
   if(!t)throw sorry
   let v
   try{v=await api({op:'phoneJoin',phone:t.phone,ticket:t.ticket,code:f.code,...linkKey()})}catch{throw sorry}
   return textIn(v,t.phone,t.ticket)
  }
  groupEmail=''
  rememberCode();keepSpare()
  return render()
 }
 if(job==='code'){introTexts=!!f.introTexts;phone=window.TownPhone?TownPhone.digits(f.phone,f.country):f.phone.trim();if(!phone)throw Error('Check your country and mobile number.');await api({op:'code',phone});return login(true)}
 if(job==='login'){
  await api({op:'login',phone,code:f.code,introTexts})
  if(data.practice&&sessionStorage.getItem(seatKey))await api()
  return render()
 }
 if(job==='chat'){
  const id=formNode.dataset.id
  if(!f.body.trim())throw Error('Write a message first.')
  await api({op:'chat',to:id,body:f.body})
  formNode.querySelector('.thread').outerHTML=threadView(by(id))
  const list=formNode.querySelector('.thread');list.scrollTop=list.scrollHeight
  formNode.reset();return
 }
 if(job==='wassup'){
  const id=formNode.dataset.id,p=by(id)
  if(p.talk==='received')justOpened('chat',id)
  await api({op:job,to:id,body:f.body})
  return actWassup(by(id)||p,f.body.trim())
 }
 if(job==='doorNote'){
  await api({op:job,to:formNode.dataset.id,body:f.body})
  dialog.close();const id=formNode.dataset.id;visit(w=>{w.exploreDoor(id);house(id)});toast('✉ Message left at the door',true);return
 }
 if(job==='onboard'){
  if(step===0)readName(f)
  if(step===2){currentPicker();return finish()}
  step++;return onboarding()
 }
 if(job==='edit'){
  if(editor==='tags')currentPicker()
  else if(editor==='dates'){
   if(f.dating&&!f.adult)throw Error('Please confirm you’re at least 18.')
   draft.adult=!!f.adult;draft.dating=!!f.dating
  }else if(editor==='homes'){
   draft.homes=readHomes();draft.homesHidden=!!f.homesHidden
  }else if(editor==='seeking'){
   Object.assign(draft,readSeeking(f))
  }else if(editor==='links'){
   draft.links=readLinks()
  }else if(editor==='bio'){
   const fold=k=>dialog.querySelector('[data-fold='+k+']')
   if(currentPicker)try{currentPicker()}catch(e){fold('tags').open=true;throw e}
   try{draft.links=readLinks()}catch(e){fold('links').open=true;throw e}
   if(draftHomes)try{draft.homes=readHomes();draft.homesHidden=!!f.homesHidden}catch(e){fold('homes').open=true;throw e}
   let wants
   try{wants=readSeeking(f)}catch(e){fold('seeking').open=true;throw e}
   Object.assign(draft,{name:f.name,bio:f.bio,status:f.status},wants)
   draft.noRomance=!f.townRomance
   if(data.claudeActivities)draft.plainActivities=!f.ownActivities
  }else if(['house','avatar'].includes(editor)){
   if(f.prompt?.trim()&&f.prompt!==applied){
    if(!data.avatarAI||/^(?:(?:red|pink|green|teal|blue|orange|yellow|white|black|purple|brown|grey|gold|blond(?:e)?|and|hair|curls|glasses|beard|cottage|tower|dome|shop|roof|flowers|shirt)\b|[, .])+$/i.test(f.prompt))previewWords()
    else {
     const el=formNode.querySelector('[name=prompt]'),section=el.closest('details')
     if(section)section.open=true
     el.focus()
     throw Error('Preview your description first, or clear it to save the current design.')
    }
   }
   readStyle();if(editor==='house')Object.assign(draft,{house:f.house,service:f.service})
  }else Object.assign(draft,f)
  draft.adult=draft.dating||!!draft.seeking?.includes('Love')
  // Homes are only sent when their editor was open, so other edits never write them.
  if(!draftHomes){delete draft.homes;delete draft.homesHidden}
  await api({op:'profile',profile:draft,changed:changes(),photo})
 }else if(job==='prefs')await api({op:'prefs',prefs:Object.fromEntries(Object.keys(f).map(k=>[k,true]))})
 else await api({op:job,to:formNode.dataset.id,...f})
 render();toast(job==='edit'?'Saved':job==='prefs'?'Preferences saved':'In their inbox',true)
}
async function act(a,id,b){
 if(looking&&!me&&!['close','lookSignIn','lookFollow','lookPeople','lookOpen'].includes(a))return askSignIn()
 const p=by(id)
 if(a.startsWith('phone')&&a!=='phone')return phoneAct(a)
 if(b?.closest('#arrival')){settleIn();if(a==='settle')return world.contentWindow.goHome?.()}
 switch(a){
 case 'look':return startLooking()
 case 'lookSignIn':return stopLooking()
 case 'lookPeople':return lookPeople()
 case 'lookOpen':return lookPerson(looking?.people.find(q=>q.id===id))
 case 'lookFollow':dialog.close();return world.contentWindow.followKey(id)
 case 'close':return requestClose()
 case 'cancel':return dialog.close()
 case 'skip':return (route==='town'?world:main).focus()
 case 'claimSearch':return claimSearch()
 case 'clearSearch':contactQuery=contactCategory=contactDetail='';render();return $('search').focus()
 // Looking at someone else's character leaves nothing of theirs behind.
 case 'startFresh':{const {tags,passions}=draft;draft={...structuredClone(me),tags,...(passions?{passions}:{})};characterChoice='';editMode='avatar';step=0;return onboarding()}
 case 'tryCharacter':return tryCharacter(id)
 case 'tryArt':editMode=id;return renderStudio()
 case 'useCharacter':return useCharacter(id)
 case 'mapSearch':return mapSearch()
 case 'discover':return discover()
 case 'tea':return showTea()
 case 'teaPlay':return playTea(id)
 case 'song':return visit(w=>{if(!w.playRecord?.(id))toast('The town is still opening.')})
 case 'concert':return visit(w=>w.document.getElementById('east')?.click())
 case 'changeEmail':lastEmail=groupEmail;groupEmail='';rememberCode();return login()
 case 'resendMail':await askCode(groupEmail);rememberCode(groupEmail);login();return toast('A new code is on its way')
 case 'join':await api({op:'join',invite:data.groupPilot?groupKey:inviteCode});inviteCode=null;return render()
 case 'phone':return login()
 case 'resend':await api({op:'code',phone});return login(true)
 case 'demo':phone='+1202555010'+id;await api({op:'login',phone,code:'123456'});return render()
 case 'logout':if(data.pilot&&!confirm(data.groupPilot?(data.phoneSignIn?'Use your number or email to come back. Sign out?':data.emailPilot?'Use your group link and email to come back. Sign out?':'Signing out loses access to this character. Continue?'):'You’ll need a new invitation to return. Sign out?'))return;sessionStorage.removeItem(seatKey);await api({op:'logout'});forgetJoining();location.replace('/');return
 case 'sound':setSound(!sound);if(b)b.textContent='Sound '+(sound?'on':'off');ring();return
 case 'seats':if(data.practice)return seats();return
 case 'seat':if(data.practice&&p)return testSeat(p.id);return
 case 'account':return go('person/'+me.id)
 // The logo leads back to the whole town from anywhere.
 case 'home':if(route==='town'){$('scene').replaceChildren();world.contentWindow?.goHome?.()}return go('town')
 case 'go':return id==='activity'?moments(me):go(id)
 case 'homie':return go('person/'+id)
 case 'profile':case 'neighbour':case 'openPerson':return openPerson(id)
 case 'activity':return moments(p)
 case 'older':return moments(p,Number(dialog.dataset.limit)+4)
 case 'again':return meet(p,'prank',b.dataset.variant)
 case 'decorate':return decorateInside()
 case 'edit':return edit(id)
 case 'previous':if(step===2)currentPicker();step--;return onboarding()
 case 'finish':if(main.querySelector('[aria-busy=true]'))return toast('Wait for the preview to finish.');if(step===0)readName(Object.fromEntries(new FormData(b.form)));if(step===2)currentPicker();return finish()
 case 'preview':
  editMode=id
  for(const option of b.parentElement.children)option.setAttribute('aria-pressed',option===b)
  main.querySelector('.houseShuffle').hidden=id!=='house'
  main.querySelector('.avatarControls').hidden=id!=='avatar'
  return renderStudio()
 case 'wear':{
  const list=b.form.elements.look
  list.value=id==='next'?(+list.value+1)%list.length:id==='prev'?(+list.value+list.length-1)%list.length:id
  list.dispatchEvent(new Event('change',{bubbles:true}))
  return
 }
 case 'invent':{
  const el=b.form.querySelector('.designer[data-mode=avatar] textarea')
  if(el.closest('details'))el.closest('details').open=true
  el.placeholder='I ride a giant watermelon slice with a trail of stars'
  el.focus();el.scrollIntoView({block:'center'});return
 }
 case 'shelf':return tryShelf(Number(id),b)
 case 'redraw':return renderStudio()
 case 'rotate':angle+=Math.PI/3;return renderStudio()
 case 'shuffle':
  for(const field of (dialog.open?dialog:main).querySelectorAll('.designer[data-mode=house] textarea')){
   field.value='';field.dispatchEvent(new Event('input',{bubbles:true}));applied=''
  }
  shuffle()
  if(dialog.open&&editor&&dialog.querySelector('details'))syncControls()
  else if(step===1)syncControls(main)
  return
 case 'clearArt':
  if(editMode==='house'){draft.style.structure=[];draft.style.houseArt=[];if(draft.style.shape==='custom')draft.style.shape='cottage'}
  else {Object.assign(draft.style,{sculpt:[],bodyArt:[],hatArt:[],headArt:[],rideArt:[]});if(draft.style.mask==='custom')draft.style.mask='human';if(draft.style.craft==='custom')draft.style.craft='cloud'}
  return syncControls(b.closest('dialog')||main)
 case 'apply':return previewWords()
 case 'offHome':case 'onHome':await api({op:'offHome',to:id,off:a==='offHome'});return profile(by(id))
 case 'homeAdd':if(draftHomes.length>=5)throw Error('Up to five homes.');draftHomes.push({name:'',with:[]});drawHomes();dialog.querySelector('[name=home'+(draftHomes.length-1)+']').focus();return
 case 'homeDrop':draftHomes.splice(Number(id),1);drawHomes();return
 case 'mateDrop':{const [i,k]=id.split(':').map(Number);draftHomes[i].with.splice(k,1);drawHomes();return}
 case 'matePick':{const cut=id.indexOf(':'),who=id.slice(cut+1);return addMate(Number(id.slice(0,cut)),{id:who,name:townsperson(who).name})}
 case 'mateName':return addMate(Number(id),{name:dialog.querySelector('[name=mate'+id+']').value.trim()})
 case 'linkAdd':return addLink()
 case 'drop':b.parentElement.remove();return
 case 'clearPhoto':photo='';$('portrait').innerHTML=face({...me,photo:''});$('image').value='';b.hidden=true;dialog.querySelector('.photoPick').focus();return
 case 'prefs':return prefs()
 case 'dates':return me.dating?show('Open to dates','<div class="stack">'+(other().filter(p=>p.dating).map(p=>row(p)).join('')||'<p>No other matches yet.</p>')+editBtn('dates','My preference')+'</div>'):edit('dates')
 case 'inside':return visit(w=>{if(!w.enterHome(id))toast('The town is still opening.')})
 case 'venue':case 'door':return visit(w=>w.exploreDoor(id))
 case 'play':dialog.close();world.contentWindow.meetUp(id,'place');return venue(id)
 case 'done':world.contentWindow.goHome();$('scene').innerHTML='';return
 case 'remove':if(confirm('Remove your place and free the plot?')){await api({op:'remove',id});$('scene').innerHTML='';return go('town')}return
 case 'meetList':return openMeet()
 case 'meetMore':return moreToMeet()
 case 'meetByName':case 'introStart':{
  const choice=a==='meetByName',best=suggest().map(([p])=>p)
  return show(choice?'Who would you like to meet?':'Who would you like to introduce?',(choice?'<p>Choose someone and your avatars will meet up.</p>':'')+([...best,...other().filter(p=>!best.includes(p))].map(p=>row(p,common(p).join(' · '),choice?'meet':'intro')).join('')||'<p>No neighbours yet.</p>'))
 }
 case 'noteAtDoor':
  show('At '+esc(p.name)+'’s door',form(area('body','Your message','',240)+'<small>Only '+esc(p.name)+' sees this, in their town inbox.</small>'+submit('Leave message'),'doorNote'))
  dialog.querySelector('form').dataset.id=id
  return
 case 'notNow':case 'notNowUndo':case 'notNowAll':return hideMeet(a,id)
 case 'intro':return connect(id)
 case 'expandProfile':return expandProfile()
 case 'waveTogether':{
  world.contentWindow.waveTogether?.()
  const label=b.innerHTML;b.disabled=true;b.textContent='👋 Waving!'
  setTimeout(()=>{b.innerHTML=label;b.disabled=false},2200)
  toast('You and '+p.name+' waved in town. No message sent.');return
 }
 case 'meet':return meet(p,'meet')
 case 'follow':dialog.close();$('scene').replaceChildren();showFollowed();if(route!=='town')return visit(w=>w.followKey(id));return world.contentWindow.followKey(id)
 case 'replay':{
  const e=data.events.find(e=>e.id===id)
  return visit(w=>{w.meetUp(e.from,'received',e.variant);$('scene').innerHTML='<div class="tile between">'+TownUI.item('prank',e.variant)[2]+' from '+esc(by(e.from).name)+btn('done','Done')+'</div>'})
 }
 case 'conversation':{
  await api()
  const other=by(id)
  if(!other||other.blocked)return toast('That conversation is closed.')
  if(other.thread.some(t=>t.from===id))justOpened('chat',id)
  show(esc(other.name),form((other.thread.length?'':'<p class="muted">Only '+firstName(other)+' sees this, in their Inbox.</p>')+threadView(other)+area('body','Your message','',480)+submit('Send message'),'chat'))
  dialog.querySelector('form').dataset.id=id
  const list=dialog.querySelector('.thread');list.scrollTop=list.scrollHeight
  return
 }
 case 'wassup':{
  const q=p||neighbour(id)
  if(!q)return
  // Whether they can get it is said here, at the moment it matters, and nowhere before.
  return q.local?actWassup(q):sayWassup(q)
 }
 case 'block':
  return show('Block '+esc(p.name)+'?','<p>You won’t get wassups, messages, presents or pranks from each other, and what they sent leaves your Inbox. We won’t tell them, but they may notice. You can still see each other in town.</p><div class="row">'+btn('blockYes','Block','primary',id)+btn('cancel','Cancel','ghost')+'</div>'+errors)
 case 'blockYes':case 'unblock':{
  const on=a==='blockYes'
  await api({op:'block',to:id,on});dialog.close();render()
  return toast(on?p.name+' is blocked.':p.name+' is unblocked.')
 }
 case 'reopenGift':{
  const e=data.events.find(e=>e.id===id&&e.type==='gift')
  if(e)return revealPresent(e)
  return
 }
 case 'open':{
  if(!me.gift)return
  const parcel=data.parcel||data.events.find(e=>e.type==='gift')
  await api({op:'open'});render();house(me.id);return revealPresent(parcel,true)
 }
 case 'gift':case 'prank':return a==='gift'&&p.gift?toast('A gift is already waiting at their door.'):pickSurprise(p,a)
 case 'give':case 'pop':{
  const gift=a==='give',variant=dialog.querySelector('[name=choice]:checked').value
  await api({op:gift?'gift':'prank',to:id,variant,body:dialog.querySelector('[name=note]')?.value})
  if(gift)visit(w=>{
   w.exploreDoor(id)
   const {icon:emoji,name:label}=giftInfo(variant)
   $('scene').innerHTML='<div class="tile stack">'+header(emoji+' Delivered',btn('done','Done'))+'<p>'+esc(label)+' at '+esc(p.name)+'’s door.</p></div>'
   ring(true)
  })
  else meet(by(id),'prank',variant)
  return
 }
 }
}
// Looking around without signing in. The server sends only names, photos,
// avatars and houses, so there is nothing more here to hide.
let looking=null
async function startLooking(){
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'look'})}),v=await res.json()
 if(v.error)throw Error(v.error)
 looking=v;render()
}
function stopLooking(){
 looking=null;dialog.close();world.onload=null;world.removeAttribute('src');$('scene').replaceChildren();render()
}
const joinNote=()=>groupKey?'New here? You can join from the next screen.':'New here? Joining needs the link from your group chat.'
function askSignIn(){show('Sign in to see more','<p>'+joinNote()+'</p>'+btn('lookSignIn','Sign in','primary')+btn('close','Keep looking','ghost'))}
function lookTown(){
 $('village').hidden=false;$('nearby').innerHTML=''
 main.innerHTML='<div class="bar lookBar"><span>You’re just looking</span>'+btn('lookPeople','Find people')+btn('lookSignIn','Sign in','primary')+'</div>'
 if(world.getAttribute('src'))return
 world.onload=()=>{fitMap();showControls();world.contentWindow.onCastReady=lookReady;lookReady()}
 world.src='/map.html'
}
function lookReady(){
 const w=world.contentWindow
 if(!w.castReady||!looking)return
 const open=id=>lookPerson(looking.people.find(p=>p.id===id)),ask=()=>askSignIn(),nothing=()=>{}
 if(!w.document.getElementById('lookStyle'))w.document.head.insertAdjacentHTML('beforeend','<style id="lookStyle">#mapTools,#memberActions>p{display:none!important}</style>')
 Object.assign(w,{namedTown:true,residentCard:id=>residentCard(looking?.people.find(p=>p.id===id),null),mapTool:ask,overlapFor:()=>[],onSelection:nothing,chatAbout:undefined,recordMoment:nothing,actOnResident:open,onViewProfile:open,onPortrait:nothing,onDistrictChange:nothing,onHomeGift:ask,impact:nothing,cardAction:ask,sceneEnded:nothing,
  onDoor:id=>{const place=looking.places.find(p=>p.id===id);place?toast(place.name):open(id)}})
 w.setTownEvent?.()
 w.populateTown(looking.people,looking.places,'')
 openClose(false)
}
function lookPeople(){
 show('Who lives here','<label>Find a friend<input type="search" maxlength="48" autocomplete="off" placeholder="Name"></label><div class="lookList">'+looking.people.toSorted((a,b)=>a.name.localeCompare(b.name)).map(p=>btn('lookOpen',esc(p.name),'',p.id)).join('')+'</div><p class="muted" hidden>Nobody here by that name.</p>')
 const box=dialog.querySelector('input'),plain=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 box.oninput=()=>{let n=0;for(const b of dialog.querySelectorAll('.lookList button')){b.hidden=!plain(b.textContent).includes(plain(box.value.trim()));n+=!b.hidden}dialog.querySelector('.muted').hidden=n>0}
}
function lookPerson(p){
 if(!p)return
 const w=world.contentWindow,face=p.photo,home=p.homePic||w.residentHome?.(p.id),figure=p.figure||w.residentFigure?.(p.id)
 show(esc(p.name),'<div class="lookPerson">'+(face?'<img src="'+esc(face)+'" alt="">':'')+(figure?'<img class="whole" src="'+esc(figure)+'" alt="Avatar">':'')+(home?'<img class="whole" src="'+esc(home)+'" alt="House">':'')+'</div><p><b>Sign in to see more</b><br><small>'+joinNote()+'</small></p>'+btn('lookSignIn','Sign in','primary')+btn('lookFollow','Find on map','',p.id))
 // If a picture won't load, the map's own drawing takes its place.
 for(const i of dialog.querySelectorAll('.lookPerson img'))i.onerror=()=>{const drawn=i.alt==='House'?w.residentHome?.(p.id):i.alt&&w.residentFigure?.(p.id);i.onerror=null;if(drawn&&i.src!==drawn)i.src=drawn;else i.remove()}
}
// On a slow connection the button that was pressed shows it is still working, so nobody thinks the town froze.
async function perform(fn,button){
 if(pending)return
 pending=true
 // Some answers take a few seconds on purpose. The button shows it heard.
 const signing=button?.closest('.login'),wait=button&&setTimeout(()=>signing?button.classList.add('waiting'):button.setAttribute('aria-busy','true'),signing?250:500)
 try{await fn()}catch(e){error(e)}finally{pending=false;clearTimeout(wait);button?.classList.remove('waiting');button?.removeAttribute('aria-busy')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(b){if(b.dataset.act!=='sound')ring(false,['go','home','close','done','account','settle'].includes(b.dataset.act)?'whoosh':b.classList.contains('primary')?'coin':'confirm');perform(()=>act(b.dataset.act,b.dataset.id,b),b.closest('.designer')?null:b)}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&meetingId&&route==='town'&&!dialog.open){world.contentWindow.goHome();return}
 const rack=e.target.closest('.outfits')
 if(!rack)return
 const columns=getComputedStyle(rack).gridTemplateColumns.split(' ').length
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key]
 if(!delta)return
 e.preventDefault()
 const next=rack.children[Number(e.target.dataset.id)+delta]
 if(next){next.focus({preventScroll:true});next.click()}
})
document.addEventListener('submit',e=>{e.preventDefault();perform(()=>send(e.target),e.submitter||e.target.querySelector('button.primary'))})
window.onhashchange=()=>{
 // The invite link opened in a tab that already shows the town. The page only reads the link as it loads.
 if(!me&&/^#join\/[a-zA-Z0-9_-]{32}$/.test(location.hash))return location.reload()
 if(data?.practice&&readSeat())return location.reload()
 if(dirtyStudio())return requestClose()
 render()
 if(houseWaiting&&houseWaiting.from!=='town'&&location.hash.slice(1)===houseWaiting.from)houseReturn()
}
window.addEventListener('resize',()=>{if($('studio'))renderStudio()})
let refreshed=0,refreshing=false
async function refresh(force=false){
 if(document.hidden||!me?.name||pending||refreshing||ask)return
 if(dialog.open){
  const list=dialog.querySelector('.thread')
  if(!list||Date.now()-refreshed<4000)return
  const id=list.closest('form')?.dataset.id
  refreshing=true;refreshed=Date.now()
  try{
   const prior=by(id)
   await api()
   if(!list.isConnected||pending)return
   const other=by(id)
   if(!other||other.blocked){dialog.close();render();return}
   if(JSON.stringify(other.thread)!==JSON.stringify(prior.thread)){
    list.outerHTML=threadView(other)
    const updated=dialog.querySelector('.thread');updated.scrollTop=updated.scrollHeight
   }
  }catch{}finally{refreshing=false}
  return
 }
 if(!force&&Date.now()-refreshed<(route==='inbox'||meetingId?3500:14500))return
 refreshing=true;refreshed=Date.now()
 try{
  const prev=data.version
  await api()
  if(!me)return location.reload()
  if(!dialog.open&&data.version!==prev){
   if(route==='town'){nav();townReady()}
   else if(!document.activeElement.matches('input,select,textarea'))render()
  }
 }catch{}finally{refreshing=false}
}
setInterval(()=>refresh(),1000)
setInterval(refreshPassionMenu,2000)
document.addEventListener('visibilitychange',()=>refresh(true))
// Opened during an update: say so, and open by itself once the town is back.
function awayScreen(offline){
 main.innerHTML='<div class="login"><div class="panel stack away" role="status">'+logo+'<h1>'+(offline?'You’re offline':'The town is taking a quick break')+'</h1><p>'+(offline?'The town opens by itself once you’re connected.':'It’s probably being updated. This page checks again every few seconds and opens by itself.')+'</p></div></div>'
}
async function arrive(){
 try{await api()}
 catch(e){
  if(e.away)awayScreen(navigator.onLine===false)
  else main.innerHTML='<div class="login"><div class="panel stack">'+logo+'<h1>The town didn’t open</h1><p>'+esc(e.message)+'</p></div></div>'
  setTimeout(arrive,5000);return
 }
 // A reload in the middle of confirming comes back to the same step.
 if(!me||!data.askAlerts||ask&&ask.id!==me.id)ask=null
 render()
 if(ask?.when==='again')askAlerts()
 if(me&&data.phoneSignIn)textZone()
}
arrive()
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
