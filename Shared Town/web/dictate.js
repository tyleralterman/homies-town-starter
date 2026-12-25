// One cancellable request per editor.
export function mount(root,enabled,style,sync,reviewed,panel,local){
 const field=panel.querySelector('[name=prompt]')
 if(!field)return
 const label=field.closest('label')
 label.insertAdjacentHTML('afterend',`
  <small>${enabled?(local?'Experimental · Drawn on the host Mac. Complex designs can take a minute.':'Generating sends this description to '+(mount.maker||'OpenAI')+'.'):'Basic colours and styles only. AI is off.'}</small>
  <div class="row">
   <button type="button" class="primary" data-ai ${enabled?'':'hidden'}>Generate ${panel.dataset.mode==='house'?'house':'avatar'}</button>
   <button type="button" data-undo hidden>Undo preview</button>
  </div><small role="status"></small>`)
 const ai=panel.querySelector('[data-ai]')
 const undo=panel.querySelector('[data-undo]'),status=panel.querySelector('[role=status]')
 let timer,request,before
 const say=text=>{status.textContent=text}
 // Longer news would otherwise sit behind the row of buttons on a phone.
 const tell=text=>{say(text);status.scrollIntoView({block:'center'})}
 const active=()=>panel.isConnected&&!panel.closest('details:not([open])')&&!panel.closest('[hidden]')&&(root.tagName!=='DIALOG'||root.open)
 function stop(){
  clearInterval(timer)
  request?.abort()
  request=null
  ai.disabled=false;panel.removeAttribute('aria-busy')
 }
 function reset(){
  stop()
  undo.hidden=true
  say('')
 }
 const observer=new MutationObserver(()=>{
  if(!active()&&(request)){stop();say('')}
  if(!panel.isConnected)observer.disconnect()
 })
 observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']})
 const form=panel.closest('form')
 form.addEventListener('input',e=>{
  if(e.target===field){stop();say('')}
  else reset()
 })
 form.addEventListener('submit',e=>{if(request){e.preventDefault();e.stopImmediatePropagation();say('Wait for the preview before saving.')}else stop()})
 panel.querySelector('[data-act=apply]')?.addEventListener('click',()=>{
  const original={...style}
  setTimeout(()=>{before=Object.fromEntries(Object.keys(original).filter(k=>original[k]!==style[k]).map(k=>[k,original[k]]));undo.hidden=!Object.keys(before).length})
 })
 form.addEventListener('click',e=>{
  if(e.target.closest('[data-act=shuffle],[data-act=clearArt],[data-act=wear]'))reset()
 })
 field.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
   e.preventDefault()
   if(enabled)ai.click()
   else panel.querySelector('[data-act=apply]').click()
  }
 }
 undo.onclick=()=>{
  reset()
  Object.assign(style,before);reviewed(field.value)
  sync()
  say('Previous design restored.')
 }
 ai.onclick=async()=>{
  if(!enabled||!active()||request)return
  const description=field.value
  if(!description.trim()){say('Describe a change first.');field.focus();return}
  const current=request=new AbortController()
  const old=form.querySelector('.error');if(old)old.textContent=''
  ai.disabled=true
  panel.setAttribute('aria-busy','true');say('Building your preview…')
  const start=Date.now()
  timer=setInterval(()=>say('Building your preview… '+Math.floor((Date.now()-start)/1000)+'s'),1000)
  try{
   const res=await fetch('/api',{method:'POST',headers:{...seatHeader(),'Content-Type':'application/json'},
    body:JSON.stringify({op:'avatarPreview',description,mode:panel.dataset.mode}),signal:AbortSignal.any([current.signal,AbortSignal.timeout(95000)])})
   // While the town restarts, its address answers with a web page instead of a design.
   const result=await res.json().catch(e=>{throw e.name==='SyntaxError'?Object.assign(e,{away:true}):e})
   if(request!==current||!active())return
   if(res.status===401){tell('Your sign-in ended. Reload this page to sign in again.'+(root.tagName==='DIALOG'?'':' What you made so far is kept.'));return}
   if(!res.ok){tell(result.error||'AI unavailable. Try the controls.');return}
   if(!Object.keys(result.patch).some(k=>JSON.stringify(result.patch[k])!==JSON.stringify(style[k]))){say('No visible change. Try describing a different shape or colour.');return}
   reviewed(description)
   before=Object.fromEntries(Object.keys(result.patch).map(k=>[k,style[k]]))
   Object.assign(style,result.patch)
   sync()
   undo.hidden=false
   const labels=Object.entries(result.patch).filter(([k,v])=>JSON.stringify(before[k])!==JSON.stringify(v)&&v!=='none'&&v!=='custom'&&(!Array.isArray(v)||v.length))
    .map(([k,v])=>Array.isArray(v)?k==='structure'?'new house':k==='sculpt'?v.map(p=>p[0]).join(' · '):'custom '+k.replace('Art',''):k==='mask'?v+' head':k==='legs'?v+' legs':k==='foundation'?v+' base':k==='shape'?v+' house':k==='travelForm'?v:({maskColor:'head colour',aura:v,skin:'skin colour',look:'outfit',shirt:'fabric colour',locks:'hair colour',paint:'wall colour'}[k]||k))
   say('Preview ready. '+(labels.length?'Check the fit — '+labels.slice(0,6).join(' · ')+'.':'Check your design before saving.'))
   if(document.activeElement===field)field.blur()
   root.querySelector('#studio')?.scrollIntoView({block:'nearest'})
  }catch(e){
   if(current!==request)return
   const again=' Press Generate to try again'
   tell(navigator.onLine===false?'You’re offline.'+again+' once you’re connected.':e.name==='TimeoutError'?'That took too long.'+again+'.':e.away||e.name==='TypeError'?'The town is taking a quick break.'+again+' in a minute. Your description is still here.':'AI unavailable. Use the controls.')
  }
  finally{if(request===current)stop()}
 }
}
