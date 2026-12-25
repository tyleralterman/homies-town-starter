// Keep shopping state in the open dialog. Only the design is added to the
// shared catalogue. Delivery and its note are a separate, private action.
function giftInfo(id){
 return data.gifts?.find(g=>g.id===id)||{icon:'🎁',name:'Gift',left:'✦',right:'✦',color:'#296758'}
}
function miniature(g){
 const {vessel,subject,sparks}=g.art
 const beacon='<path fill="#ffd779" opacity=".38" d="M49 46L22 38L18 52ZM51 46L78 38L82 52Z"/><path fill="#102c44" d="M20 77L40 67L53 65L80 76Z"/><path fill="#ffedc4" d="M39 72L44 49H56L61 72Z"/><path fill="#dc4634" d="M42 58L43 53L57 56L58 61ZM40 67L41 62L59 65L60 70Z"/><path fill="#0e2542" d="M40 49H60V52H40ZM47 73V68Q50 64 53 68V73Z"/><path fill="#ffdf61" stroke="#51253b" d="M44 49V42H56V49Z"/><path fill="#ff5941" d="M40 42L50 34L60 42Z"/><path stroke="#ffc875" d="M50 36V31"/><circle cx="50" cy="46" r="3" fill="#fffcd0"/>'
 const shape=vessel==='bottle'?'M40 21H60V32C87 41 88 80 68 88Q50 92 32 88C12 80 13 41 40 32Z':vessel==='globe'?'M25 80A37 37 0 1 1 75 80Z':'M12 53A38 38 0 1 1 88 53A38 38 0 1 1 12 53Z'
 const glints=sparks?[[32,49],[65,40],[69,59],[29,64],[62,53],[36,55],[74,66],[40,39]].map(([x,y],i)=>'<g class="flicker" style="animation-delay:-'+i*.39+'s"><circle cx="'+x+'" cy="'+y+'" r="4" fill="#fedd43" opacity=".27"/><circle cx="'+x+'" cy="'+y+'" r="1.6" fill="#fff99a"/></g>').join(''):''
 return '<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="'+shape+'" fill="#0b4055" stroke="#adffef" stroke-width="2"/>'+
 (vessel==='bottle'?'<path fill="#ce8049" d="M40 12H60L58 24H42Z"/><ellipse cx="50" cy="12" rx="10" ry="3" fill="#ffd395"/><rect x="37" y="20" width="26" height="6" rx="3" fill="#92e4d9"/><path d="M38 28L62 30M38 31L62 27" stroke="#ffb44b" stroke-width="2"/>':vessel==='globe'?'<rect x="22" y="79" width="56" height="8" rx="3" fill="#d29052"/>':'')+
 (subject==='lighthouse'?beacon:'<text x="50" y="69" font-size="34" text-anchor="middle">'+esc(g.icon)+'</text>')+
 '<path fill="#4bcac4" d="M25 72Q34 68 43 73T62 73T75 73L70 79Q50 84 30 79Z"/><path d="M30 48Q23 56 26 68M71 52L73 58M36 83Q48 86 58 84" stroke="#dfffee" opacity=".7" fill="none" stroke-linecap="round" stroke-width="2"/>'+glints+'</svg>'
}
// A gift with a 3D model gets a canvas. Everything older keeps its emoji seal.
const sculpted=new Map()
let sculptor
// The town's own 90 gifts keep their shapes in one file, fetched the first time a gift is on screen.
let readyGifts=null,fetching
const loadReady=()=>fetching??=fetch('/ready-gifts.json').then(r=>{if(!r.ok)throw Error('No gift shapes');return r.json()}).then(v=>{readyGifts=v}).catch(()=>{fetching=null})
const isReady=g=>!!g.id&&!g.made&&!g.art&&!g.model
const inShape=g=>isReady(g)&&readyGifts&&Object.hasOwn(readyGifts,g.id)?{...g,model:readyGifts[g.id]}:g
function medallion(g,size='small'){
 g=inShape(g)
 if(g.model){
  const key=JSON.stringify([g.color,g.model]);sculpted.set(key,g)
  return '<span aria-hidden="true" class="toy '+size+'" style="--dye:'+esc(g.color)+'"><canvas data-toy="'+esc(key)+'"'+(size==='small'?'':' data-turn')+'></canvas></span>'
 }
 if(g.art)return '<span aria-hidden="true" class="seal" style="--dye:'+esc(g.color)+'">'+miniature(g)+'</span>'
 const legs=/^Spider-legged /i.test(g.name)?'<svg class="silkLegs" viewBox="0 0 100 80" fill="none" stroke="#1e2439" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+[-1,1].map(d=>'<path transform="translate(50 0) scale('+d+' 1)" d="M8 36L31 14L43 25 M8 40L36 29L47 43 M8 44L35 46L43 60 M7 47L26 59L27 73"/>').join('')+'</svg>':''
 return '<span aria-hidden="true" class="seal" style="--dye:'+esc(g.color)+'">'+legs+'<i>'+esc(g.left)+'</i><b>'+esc(g.icon)+'</b><i>'+esc(g.right)+'</i></span>'
}
// The 3D drawing code is only fetched once there is a 3D gift to show.
function modelGifts(root,wrapped=false){
 const list=[...root.querySelectorAll('canvas[data-toy]')]
 if(!list.length)return
 sculptor??=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='/gift3d.js';s.onload=()=>window.Gift3D?resolve():reject(Error('No 3D graphics'));s.onerror=()=>reject(Error('Gift download failed'));document.head.append(s)
 })
 sculptor.then(()=>{for(const c of list){
  if(!c.isConnected)continue
  const g=sculpted.get(c.dataset.toy),small=c.parentNode.classList.contains('small')
  window.Gift3D.show(c,g.model,g.color,!small||!!c.closest('label')?.querySelector(':checked'),wrapped)
 }}).catch(()=>{sculptor=null;for(const c of list)plainSeal(c)})
}
function plainSeal(c){
 const g=sculpted.get(c.dataset.toy);if(!g||!c.isConnected)return
 const {model,id,...rest}=g;c.parentNode.outerHTML=medallion(rest)
}
document.addEventListener('giftfail',e=>plainSeal(e.target))
async function shop(p){
 const query=async(op,fields={})=>{
  return characterRequest({op,...fields})
 }
 const [{gifts,categories}]=await Promise.all([query('giftShelf'),loadReady()])
 const collection='Made in town'
 let page=0
 show('A gift for '+esc(p.name),'<div class="shop stack tight">'+
   '<div class="shopHead"><input type="search" aria-label="Search gifts" placeholder="Search gifts">'+
   '<select aria-label="Collection">'+['All gifts',collection,...categories].map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></div>'+
   '<fieldset class="htTools"></fieldset><div class="between pages"><button aria-label="Previous gifts">‹</button><small role="status"></small><button aria-label="Next gifts">›</button></div>'+
   '<button class="make">Make a gift'+(data.avatarAI?' with AI':'')+'</button>'+
   '<input name="note" aria-label="Private gift note" maxlength="100" autocomplete="off" placeholder="Add a private note (optional)">'+
   btn('give','Leave at the door','primary',p.id)+
   '<small>'+(data.demo?'Demo · Delivered in town only.':data.pilot?'They’ll find it wrapped at their door.':'They’ll get a wrapped present and an alert if enabled.')+'</small></div>'+
   '<div hidden class="maker stack tight"></div>')
 const root=dialog.querySelector('.shop'),studio=dialog.querySelector('.maker')
 const search=root.querySelector('input'),filter=root.querySelector('select'),grid=root.querySelector('fieldset')
 const [prev,next]=root.querySelectorAll('.pages button'),give=root.querySelector('[data-act=give]')
 const clear=()=>{dialog.querySelector('.error').textContent=''}
 function draw(){
  const terms=search.value.toLowerCase().trim().split(/\s+/)
  const list=gifts.filter(g=>(filter.value===collection?g.made:!filter.selectedIndex||g.category===filter.value)&&terms.every(t=>(g.name+' '+g.category+' '+g.icon).toLowerCase().includes(t)))
  const slice=list.slice(page*9,page*9+9)
  grid.innerHTML='<legend class="htSr">Choose a gift</legend>'+slice.map((g,i)=>
   '<label><input name="choice" type="radio" value="'+esc(g.id)+'" '+(i?'':'checked')+'>'+medallion(g)+esc(g.name)+'</label>'
  ).join('')
  modelGifts(grid)
  grid.hidden=!slice.length;give.disabled=!slice.length
  prev.disabled=!page;next.disabled=list.length<=(page+1)*9
  root.querySelector('[role=status]').textContent=slice.length?(page*9+1)+'–'+(page*9+slice.length)+' of '+list.length:'No gifts here yet'
 }
 prev.onclick=()=>{page--;draw()}
 next.onclick=()=>{page++;draw()}
 search.oninput=filter.onchange=()=>{page=0;draw()}
 grid.onchange=()=>{ring();modelGifts(grid)}
 draw()
 root.querySelector('.make').onclick=()=>{
  clear();root.hidden=true;studio.hidden=false;dialog.scrollTop=0
  const ai=data.avatarAI
  studio.innerHTML='<div class="between"><button class="back ghost">‹ Gifts</button><strong>Gift workshop</strong></div>'+
   (ai?'<label>Describe your gift<textarea rows="2" maxlength="480" placeholder="A tiny lighthouse in a bottle, with fireflies"></textarea></label><small>'+(data.localAI?'AI designs a gift emblem on the host Mac.':'Only this description goes to '+(data.designedBy||'OpenAI')+'.')+'</small><button class="imagine primary">Generate gift</button><p class="making" role="status" hidden></p><button class="hand ghost">Design by hand</button>':'')+
   '<div class="proof stack tight" hidden></div>'
  const proof=studio.querySelector('.proof'),back=studio.querySelector('.back'),prompt=studio.querySelector('textarea'),generate=studio.querySelector('.imagine')
  const active=()=>back.isConnected&&dialog.open&&!studio.hidden
  const leave=()=>{clear();root.hidden=false;studio.hidden=true;studio.replaceChildren();dialog.scrollTop=0;modelGifts(grid);root.querySelector('.make').focus({preventScroll:true})}
  back.onclick=leave
  function preview(g){
   clear();proof.hidden=false
   proof.innerHTML='<div class="sample"></div>'+input('title','Gift name',g.name,42)+
    '<div class="materials">'+select('category','Collection',categories,g.category)+'<label>Wrap<input name="color" type="color" value="'+esc(g.color)+'"></label></div>'+
    (g.model?'':'<details><summary>Change symbols</summary><div class="symbols">'+['left','icon','right'].map((k,i)=>select(k,['Left','Main','Right'][i],[...new Set([g[k],'✦','✨','🌙','🦋','🌸','⭐','💫','💎','💚','🔥',...gifts.filter(a=>!a.made).map(a=>a.icon)])],g[k])).join('')+'</div></details>')+
    '<small>Everyone in town can reuse this design. Leave personal details for the private note.</small><button class="add primary">Add to gifts</button>'
   const read=()=>({...g.art&&{art:g.art},...g.model&&{model:g.model},...Object.fromEntries(['name','category','color','left','icon','right'].map(k=>[k,proof.querySelector('[name='+(k==='name'?'title':k)+']')?.value??g[k]]))})
   const sample=()=>{const now=read(),box=proof.querySelector('.sample'),toy=box.querySelector('canvas')
    // A new paper colour repaints the same picture, so the gift keeps dancing.
    if(toy&&now.model){sculpted.set(toy.dataset.toy,now);toy.parentNode.style.setProperty('--dye',now.color);return modelGifts(box)}
    box.innerHTML=medallion(now,'big');modelGifts(box)}
   proof.oninput=sample;sample()
   const add=proof.querySelector('.add')
   add.onclick=async()=>{
    clear();add.disabled=true;back.disabled=true;if(generate)generate.disabled=true
    try{
     const {added}=await query('addGift',{design:read()})
     if(!active())return
     gifts.unshift(added);filter.value=collection;search.value='';page=0;draw();leave()
     ring(true);root.querySelector('input:checked').focus({preventScroll:true})
    }catch(e){if(active())error(e)}finally{back.disabled=add.disabled=false;if(generate)generate.disabled=false}
   }
  }
  function hand(){preview({name:'',category:'Keepsakes',color:'#246366',icon:'🎁',left:'✨',right:'🌙'})}
  if(!ai)return hand()
  const manual=studio.querySelector('.hand')
  manual.onclick=()=>{manual.hidden=true;hand()}
  prompt.focus()
  generate.onclick=async()=>{
   if(!prompt.value.trim())return prompt.focus()
   clear();manual.hidden=true;generate.disabled=true;generate.setAttribute('aria-busy','true');prompt.readOnly=true
   generate.textContent='Making your gift…';proof.hidden=true
   const making=studio.querySelector('.making');making.hidden=false;making.textContent=data.localAI?'':'Building it piece by piece in 3D. This can take up to a minute.'
   try{
    const {design}=await query('giftPreview',{description:prompt.value})
    if(active()){preview(design);generate.classList.remove('primary');ring(true);proof.querySelector('.sample').scrollIntoView({block:'nearest',behavior:'smooth'})}
   }catch(e){if(active()){manual.hidden=false;error(e)}}
   finally{making.hidden=true;generate.removeAttribute('aria-busy');generate.disabled=prompt.readOnly=false;generate.textContent='Generate again'}
  }
 }
}

