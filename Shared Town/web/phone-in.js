'use strict'
// Signing in with a phone number, and choosing alerts. Only used once the server says
// phoneSignIn is on. Shares app.js's helpers. Until someone is in, the number
// stays in this browser tab only.
// People who come back by email land on the email screen on this device.
let byEmail=(()=>{try{return localStorage.signInBy==='email'}catch{return false}})(),phoneStep={}
const noteWay=()=>{if(data.phone)try{localStorage.signInBy=data.phone.number||!data.phone.email?'phone':'email'}catch{}}
// Phones often reload the page on the way back from another app, so the step waits here.
function keepStep(){try{phoneStep.at?sessionStorage.phoneStep=JSON.stringify({...phoneStep,key:groupKey,until:phoneStep.until||Date.now()+600000}):sessionStorage.removeItem('phoneStep')}catch{}}
try{const v=JSON.parse(sessionStorage.phoneStep||'null');if(v?.until>Date.now()){phoneStep=v;byEmail=false}}catch{}
// Someone who asked for a text and then for an email (or the other way round) has two codes on
// the way. The one they left stays good here, so whichever arrives first can be typed.
let spare=(()=>{try{const v=JSON.parse(sessionStorage.spareCode||'null');return v?.until>Date.now()?v:null}catch{return null}})()
// One that ran out while the tab sat open is forgotten, so no number or email lingers.
if(!spare)try{sessionStorage.removeItem('spareCode')}catch{}
function keepSpare(v){spare=v&&v.until>Date.now()?v:null;try{spare?sessionStorage.spareCode=JSON.stringify(spare):sessionStorage.removeItem('spareCode')}catch{}}
const spareFor=kind=>spare?.kind===kind&&spare.until>Date.now()&&spare.key===(groupKey||'')?spare:null
const phoneShown=()=>window.TownPhone?.numberInfo(phoneStep.phone||'',region)?.display||phoneStep.phone||''
const linkKey=()=>groupKey?{invite:groupKey}:{}
const policy='<a href="/texts" target="_blank" rel="noopener">How texts work</a>'
const codeField=label=>input('code',label,'',12,'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required')
const page=(title,body,foot='')=>{main.innerHTML='<div class="login"><div class="panel stack">'+logo+'<h1>'+title+'</h1>'+body+(foot?'<small>'+foot+'</small>':'')+'</div></div>'}
// Typing or pasting the last digit is enough.
// Both code screens are one layout: where the code went, the box, then the two ways out.
const sentTo=(to,act)=>'<div class="sentTo"><b>'+esc(to)+'</b>'+btn(act,'Change','ghost')+'</div>'
const codeScreen=({title,to,change,lines='',label,job,resend,other,foot=''})=>page(title,
 sentTo(to,change)+lines+form(codeField(label)+errors+submit('Sign in'),job,'')+'<div class="between codeWays">'+btn(resend,'Send a new code','ghost')+(other?btn(other[0],other[1],'ghost'):'')+'</div>',foot)
const readyCode=root=>{const e=root.querySelector('[name=code]');e.focus();e.oninput=()=>{e.value=e.value.replace(/\D/g,'').slice(0,6);if(e.value.length===6)e.form.requestSubmit()}}
function phoneLogin(){
 keepStep()
 const s=phoneStep.at
 if(s==='code'){
  codeScreen({title:'Check your texts',to:phoneShown(),change:'phoneBack',label:'Code from the text',job:'phoneJoin',resend:'phoneResend',other:['phoneEmailInstead','Use email instead'],
   lines:groupKey?(phoneStep.low?'<p><b>The town is nearly out of texts for new numbers today.</b> If yours doesn’t arrive in a minute, use email instead.</p>':''):'<p>If this number is on the town’s list, a code is on its way.</p>'+(phoneStep.cut?'':'<p><b>New here, or no code?</b> Open the invite link. If you don’t have it, ask your host.</p>'),
   foot:phoneStep.cut?'New here? Part of your link is missing. Open the whole link, or ask your host for it.':groupKey?'No text after a minute? Use email. New numbers from outside the US and Canada can’t get texts yet.':''})
  return readyCode(main)
 }
 if(s==='account'){
  const {hint,canStart,old,taken}=phoneStep,tell='If someone else has your character, tell the friend who invited you.'
  if(hint)return page('Is this you?','<p>You’re already in town. You joined with <b>'+esc(hint)+'</b>. We’ll email a code there to connect your number.</p>'+form(submit('Email me a code'),'phoneEmail')+btn('phoneNew','That’s not my email. Start fresh','ghost'),tell)
  if(taken)return page('Is this you?','<p>Your character is already in town, with a different number. If that was you, sign in with that number.</p>'+btn('phoneBack','Use my other number','primary')+btn('phoneNew','That wasn’t me. Start fresh','ghost'),tell)
  if(canStart&&!old)return page('Is this your first time here?','<p>Your number is confirmed.</p>'+btn('phoneNew','Yes, I’m new here','primary')+btn('phoneOld','I joined by email before'))
  return page('Connect your home','<p>Your number is confirmed. Enter the email you joined with, so you keep your home.</p>'+form(input('email','The email you joined with','',254,'type="email" autocomplete="email" required')+submit('Email me a code'),'phoneEmail')+(canStart?btn('phoneAccount','Go back','ghost'):''),
   canStart?'':'New here? Open the link in your group chat to join.')
 }
 if(s==='email'){
  page('Check your email','<p>If that address has already joined, a six-digit code is on its way. It lasts 10 minutes.</p>'+form(codeField('Code from the email')+submit('Connect and enter town'),'phoneLink')+btn('phoneAccount','Go back or resend','ghost'),'Next time, your number is all you need.')
  return readyCode(main)
 }
 // Texts can't reach every country, so email appears there, or when a text can't be sent.
 page(groupKey?'Join fellow homies':'Sign in',
  form(phoneFields('Your mobile number',phoneStep.phone||'')+submit('Text me a login code')+'<div id="abroad" class="stack tight" hidden><small>Texts don’t reach every country yet.</small>'+btn('phoneEmailInstead','Use email instead')+'</div>','phoneCode')+(data.lookOpen?btn('look','Look around','ghost'):''))
 setupPhone()
}
function readPhone(f){
 const number=window.TownPhone?TownPhone.digits(f.phone,f.country):f.phone.trim()
 if(!number)throw Error('Check your country and mobile number.')
 return number
}
async function askText(phone){
 // low: the town is nearly out of texts for new numbers. Known and new numbers are told the same.
 try{const {ticket,low}=await api({op:'phoneCode',phone,...linkKey()});return {ticket,...(low?{low}:{})}}
 catch(e){
  if(e.status!==403||!groupKey)throw e
  // Links never expire. If the town's link was ever replaced, or this one was cut
  // short in a chat, people who live here still sign in as usual.
  groupKey=undefined;sessionStorage.removeItem('groupLink')
  return {ticket:(await api({op:'phoneCode',phone})).ticket,cut:true}
 }
}
// A text code that worked: into town, or on to the questions about an earlier account.
function textIn(v,phone,ticket){
 if(v?.need){phoneStep={...phoneStep,phone,ticket,at:'account',proof:v.proof,hint:v.hint,canStart:v.canStart,taken:v.taken};byEmail=false;groupEmail='';rememberCode();keepSpare();return phoneLogin()}
 groupEmail='';rememberCode();entered();return render()
}
async function phoneSend(job,f){
 if(job.startsWith('phoneAsk'))return askSend(job,f)
 if(job==='phoneCode'){
  const phone=readPhone(f)
  // The sentence about other countries only belongs with a number from one.
  const offerEmail=e=>{const other=main.querySelector('#abroad');if(other){other.dataset.keep=1;other.hidden=false;if(e.status===503||['US','CA'].includes(region))other.querySelector('small').hidden=true}throw e}
  let sent
  try{sent=await askText(phone)}catch(e){offerEmail(e)}
  phoneStep={at:'code',phone,...sent};return phoneLogin()
 }
 if(job==='phoneJoin'){
  let v
  try{v=await api({op:'phoneJoin',phone:phoneStep.phone,ticket:phoneStep.ticket,code:f.code,...linkKey()})}
  catch(e){
   // The code from the email they asked for earlier.
   const m=e.status===403&&spareFor('mail');if(!m)throw e
   try{await api({op:'join',invite:groupKey,email:m.email,code:f.code,ticket:m.ticket})}catch{throw e}
   entered();return render()
  }
  return textIn(v,phoneStep.phone,phoneStep.ticket)
 }
 if(job==='phoneEmail'){
  await api({op:'phoneEmail',proof:phoneStep.proof,...(f.email?{email:f.email.trim()}:{})})
  phoneStep.at='email';return phoneLogin()
 }
 if(job==='phoneLink'){await api({op:'phoneLink',proof:phoneStep.proof,code:f.code});entered();render();return movedNote()}
 if(job==='phoneMail'){
  const email=f.email.trim(),{ticket}=await api({op:'phoneMail',email})
  phoneStep={email,ticket}
  show('Check your email',form('<p>A six-digit code is on its way to <b>'+esc(email)+'</b>.</p>'+codeField('Code from the email')+submit('Confirm my email')+btn('phoneMail','Change email or resend','ghost'),'phoneMailCheck'))
  return readyCode(dialog)
 }
 if(job==='phoneMailCheck'){await api({op:'phoneMailCheck',...phoneStep,code:f.code});phoneStep={};toast('✦ Email confirmed');return alerts()}
 if(job==='phoneAdd'){
  const phone=readPhone(f),{ticket}=await api({op:'phoneAdd',phone})
  phoneStep={phone,ticket}
  show('Check your texts',form('<p>A six-digit code is on its way to <b>'+esc(phoneShown())+'</b>.</p>'+codeField('Code from the text')+submit('Confirm my number')+btn('phoneAdd','Change number or resend','ghost'),'phoneAddCheck'))
  return readyCode(dialog)
 }
 if(job==='phoneAddCheck'){await api({op:'phoneAddCheck',...phoneStep,code:f.code});entered();toast('✦ Number confirmed');return alerts()}
 if(job==='phoneAlerts'){
  const form=dialog.querySelector('form'),kinds=[...form.querySelectorAll('[data-text-kind]:checked')].map(e=>e.dataset.textKind),t=data.phone.texts
  if(f.textsOn&&!kinds.length)throw Error('Choose at least one kind of text, or turn texts off.')
  if(data.phone.email)await api({op:'prefs',prefs:Object.fromEntries(['intro','talk','chat','gift','prank'].map(k=>[k,!!f[k]]))})
  if(t&&data.phone.number&&!t.stopped&&(f.textsOn||t.on))await api(textChoice(!!f.textsOn,kinds))
  render();return toast('Preferences saved',true)
 }
}
const textChoice=(on,kinds)=>({op:'texts',on,kinds,zone:Intl.DateTimeFormat().resolvedOptions().timeZone})
// Texts were agreed to for the old number, so a new one asks again.
function movedNote(){if(data.phone?.texts?.moved)toast('Your number changed, so texts are off. Turn them on in Inbox, Alerts.')}
async function phoneAct(a){
 if(a==='phoneAskBack'){ask.step='';return askAlerts()}
 if(a==='phoneAskSkip'){if(!await stillMe())return;ask.t=false;return askNext()}
 if(a==='phoneBack'){phoneStep={phone:phoneStep.phone};return login()}
 if(a==='phoneResend'){const sent=await askText(phoneStep.phone);phoneStep={at:'code',phone:phoneStep.phone,...sent};phoneLogin();return toast('A new code is on its way')}
 if(a==='phoneEmailInstead'){
  if(phoneStep.at==='code')keepSpare({kind:'text',phone:phoneStep.phone,ticket:phoneStep.ticket,until:phoneStep.until||Date.now()+600000,key:groupKey||''})
  byEmail=true;phoneStep={phone:phoneStep.phone};keepStep();return login()
 }
 if(a==='phoneInstead'){
  if(groupEmail)keepSpare({kind:'mail',email:groupEmail,ticket:mailTicket,until:mailUntil(),key:groupKey||''})
  byEmail=false;try{localStorage.signInBy='phone'}catch{};lastEmail=groupEmail||lastEmail;groupEmail='';rememberCode();phoneStep={phone:phoneStep.phone};return login()
 }
 if(a==='phoneAgain'){phoneStep={at:'account',old:true,canStart:true,...await api({op:'phoneAgain'})};return phoneLogin()}
 if(a==='phoneOld'){phoneStep.old=true;return phoneLogin()}
 if(a==='phoneAccount'&&me&&phoneStep.at==='account'){phoneStep={};keepStep();return render()}
 if(a==='phoneAccount'){if(phoneStep.at==='account')phoneStep.old=false;phoneStep.at='account';return phoneLogin()}
 if(a==='phoneNew'){await api({op:'phoneNew',proof:phoneStep.proof});entered();return render()}
 if(a==='phoneAdd'){show('Add your number',form('<p>Use it to sign in. Other members never see it.</p>'+phoneFields('Your mobile number',phoneStep.phone||'')+submit('Text me a code'),'phoneAdd'));return setupPhone(dialog)}
 if(a==='phoneMail'){show('Add your email',form('<p>Use it to sign in if you lose your phone. Other members never see it.</p>'+input('email','Your email',phoneStep.email||'',254,'type="email" autocomplete="email" required')+submit('Email me a code'),'phoneMail'));return}
 if(a==='phoneOff'){if(!confirm('Remove your number? Texts stop, and you’ll sign in with your email.'))return;await api({op:'phoneOff'});toast('Number removed');return alerts()}
}
const textTerms='Up to 4 a day, never at night. Message and data rates may apply. Reply STOP to stop or HELP for help. '
function alerts(){
 const {number,email,canRemove,texts:t}=data.phone,titles={gift:'Presents',prank:'Pranks',chat:'Messages',talk:'Someone says wassup',intro:'Introductions'}
 const section=(title,body)=>'<section class="stack tight alertGroup"><h3>'+title+'</h3>'+body+'</section>'
 const textBody=!t?'':t.stopped?'<p>You replied STOP, so texts are off. To get them again, reply START to the last Homies Town text.</p>':!number?'<p>Add your number to get texts about presents and messages.</p>':
  (t.moved?'<p>Your number changed, so texts are off until you turn them on again.</p>':'')+check('textsOn','<b>Text me when something happens</b>',t.on)+'<div class="textKinds" '+(t.on?'':'hidden')+'>'+t.choices.map(([k,label])=>'<label class="check"><input type="checkbox" data-text-kind="'+k+'"'+(t.kinds.includes(k)?' checked':'')+'>'+esc(label)+'</label>').join('')+'</div><small>'+(t.soon?'<b>Texts start once the phone companies approve our number.</b> ':'')+textTerms+policy+'.</small>'
 show('Alerts',form('<p>Everything also waits in your town inbox.</p>'+
  section('Your number',number?'<div class="between"><b>'+esc(number)+'</b><div class="row">'+btn('phoneAdd','Change')+(canRemove?btn('phoneOff','Remove','ghost'):'')+'</div></div>':btn('phoneAdd','Add my number'))+
  (t?section('Texts',textBody):'')+
  (email?'':section('Your email','<p>Add one so you can still get in if you lose your phone.</p>'+btn('phoneMail','Add my email')))+
  (email?section('Emails',Object.entries(titles).map(([k,label])=>check(k,label,data.prefs[k])).join('')):'')+
  (email||t&&number&&!t.stopped?submit('Save'):''),'phoneAlerts'))
 const on=dialog.querySelector('[name=textsOn]')
 if(on)on.onchange=()=>{dialog.querySelector('.textKinds').hidden=!on.checked}
}
// On the first screen of moving in, for someone whose number opened an empty account.
function joinedBefore(){if(data.phone?.joinedBefore)main.querySelector('.panel')?.insertAdjacentHTML('beforeend',btn('phoneAgain','I joined by email before','ghost'))}
const entered=()=>{phoneStep={};keepStep();keepSpare()}
// The alerts page: a step of its own, so nothing competes with it. Carriers turn down a box that
// is ticked for people or that has to be ticked, so it starts empty and the button always works.
// Nothing is sent until a number is confirmed. Email alerts are in Inbox, Alerts.
let ask=null,askedNow=false,opened=null
try{const v=JSON.parse(sessionStorage.askStep||'null');if(v?.until>Date.now())ask=v}catch{}
function keepAsk(){try{ask?.step?sessionStorage.askStep=JSON.stringify({...ask,until:Date.now()+600000}):sessionStorage.removeItem('askStep')}catch{}}
// The shortest line Twilio's checklist passes: who, how often, the rates line, STOP, HELP and both links. What the texts are about is in the heading.
const askSmall='Homies Town, up to 4 texts a day. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. <a href="/terms" target="_blank" rel="noopener">Terms</a> · <a href="/privacy" target="_blank" rel="noopener">Privacy</a>'
function askAlerts(){
 ask??={id:me.id,when:data.askAlerts.when,t:false,step:''}
 if(!ask.saw){ask.saw=true;api({op:'alertSeen',when:ask.when}).catch(()=>{})}
 keepAsk()
 const again=ask.when==='again',{number}=data.phone
 const frame=(title,body)=>{
  if(again)show(title,body);else page(title,body)
  const root=again?dialog:main
  root.querySelector(again?'form':'.panel').classList.add('askAlerts')
  return root
 }
 if(ask.step)return readyCode(frame('Check your texts',form('<p>A six-digit code is on its way to <b>'+esc(window.TownPhone?.numberInfo(ask.phone,region)?.display||ask.phone)+'</b>.</p>'+
  codeField('Code from the text')+submit('Turn on texts')+btn('phoneAskBack','Change number or resend','ghost')+btn('phoneAskSkip','Skip texts','ghost'),'phoneAskCode')))
 const root=frame(again?esc(ask.name)+(ask.kind==='gift'?' left you a present':' reached out'):'Know when you receive presents, pranks, or messages',
  (again?'<p>Want to hear about the next one?</p>':'')+
  form('<div><label class="askRow"><input type="checkbox" name="askText"'+(ask.t?' checked':'')+'><span>Text me when a homie reaches out</span></label><small>'+askSmall+'</small>'+
   (number?'':'<fieldset hidden disabled>'+phoneFields('Your mobile number',ask.phone||'')+'<small>US and Canada numbers only for now.</small></fieldset>')+'</div>'+
   '<button class="primary"></button>','phoneAsk'))
 const box=root.querySelector('[name=askText]'),fields=root.querySelector('fieldset')
 function draw(){
  ask.t=box.checked
  if(fields)fields.hidden=fields.disabled=!ask.t
  root.querySelector('.primary').textContent=ask.t?'Turn on texts':again?'No thanks':'Continue without alerts'
 }
 box.onchange=()=>{draw();if(ask.t)fields?.scrollIntoView({block:'nearest',behavior:reduced.matches?'auto':'smooth'})}
 setupPhone(root);draw()
}
// Texts switch on only once the number is confirmed.
async function askNext(){
 try{
  if(ask.t&&!data.phone.number){ask.ticket=(await api({op:'phoneAdd',phone:ask.phone})).ticket;ask.step='text';return askAlerts()}
  const {t,when}=ask
  if(!!data.phone.texts.on!==t)await api(textChoice(t,data.phone.texts.kinds))
  await api({op:'alertAnswer',when,texts:t})
  const soon=data.phone.texts?.soon
  ask=null;askedNow=true;keepAsk();render()
  if(t)toast(soon?'Texts start once our number is approved.':'✦ Texts are on')
 }catch(e){
  // Back to the boxes, with what went wrong under them.
  if(ask?.step){ask.step='';askAlerts()}
  throw e
 }
}
// Another tab may have signed in as someone else since this page was drawn.
async function stillMe(){
 await api()
 if(me?.id===ask?.id)return true
 ask=null;keepAsk();if(dialog.open)dialog.close();render()
}
async function askSend(job,f){
 if(!await stillMe())return
 if(job==='phoneAskCode'){
  await api({op:'phoneAddCheck',phone:ask.phone,ticket:ask.ticket,code:f.code})
  return askNext()
 }
 ask.t=!!f.askText
 if(ask.t&&!data.phone.number)ask.phone=readPhone(f)
 return askNext()
}
// Someone who said no hears about alerts once more, when there is a reason to care.
function justOpened(kind,from){
 const name=people.find(p=>p.id===from)?.name
 if(data.askAlerts?.when==='again'&&!askedNow&&name)opened={kind,name,at:location.href}
}
function askLater(){
 // Closing the second page is an answer too.
 if(ask?.when==='again'){ask=null;askedNow=true;keepAsk();return api({op:'alertAnswer',when:'again'}).catch(()=>{})}
 if(!opened)return
 setTimeout(()=>{
  if(!opened||dialog.open||ask||data?.askAlerts?.when!=='again')return
  const {at,...who}=opened;opened=null
  if(at!==location.href)return
  ask={id:me.id,when:'again',t:false,e:false,step:'',...who};askAlerts()
 },0)
}
// Night-time follows the member when they travel.
function textZone(){
 const t=data.phone?.texts,zone=Intl.DateTimeFormat().resolvedOptions().timeZone
 if(t?.on&&zone&&zone!==t.zone)api({op:'textZone',zone}).catch(()=>{})
}
