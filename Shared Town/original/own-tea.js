 // The Gossip Girls' table, as in the original: the map goes to them and the list opens
 // beside it. This town adds what members really did (teaNews in web/app.js), in order of
 // date with the make-believe. A visitor's page has no such list, so they never get it.
 let leaving=false
 function rows(){
  const told=visible().map(e=>({at:e.at,icon:icons[e.type],line:news(e),love:family(e.type)==='love',go:(line,back)=>teaReplay.start(e,line,back)})).filter(r=>r.line)
  const real=(justLooking?[]:window.teaNews?.()||[]).map(n=>({...n,go:()=>window.teaOpen?.(n.act,n.id)}))
  return [...real,...told].sort((a,b)=>b.at-a.at).slice(0,40)
 }
 function draw(){
  const y=list.scrollTop,all=rows(),dayOf=at=>new Date(at).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'})
  list.replaceChildren()
  let last=''
  for(const {at,icon,line,go} of all){
   const date=dayOf(at)
   if(date!==last){
    const tag=document.createElement('h3')
    tag.textContent=date===dayOf(Date.now())?'Today':date===dayOf(Date.now()-86400000)?'Yesterday':date
    list.append(tag);last=date
   }
   const b=ownedButton('',()=>{
    const offset=list.scrollTop
    leaving=true;panel.close()
    go(line,()=>{show();list.scrollTop=offset})
   })
   const emoji=document.createElement('span');emoji.textContent=icon;emoji.setAttribute('aria-hidden','true')
   b.append(emoji,line);list.append(b)
  }
  if(!all.length)list.textContent='No news yet.'
  const names=hosts().map(c=>c.name.split(' ')[0]).join(' · ')
  panel.querySelector('div').textContent=[names,all.some(r=>r.love)?'Romance is fiction':''].filter(Boolean).join(' / ')
  list.scrollTop=y
 }
 const hosts=()=>seats.map(s=>guestKey.get(s.key)).filter(Boolean)
 // Beside the table on a wide map, below it on a phone, and always inside the map.
 function settle(){
  const r=$('stage').getBoundingClientRect(),wide=innerWidth>760,w=wide?min(365,r.width*.46):r.width-16,z=wide?4.52:r.height<400?4.9:6.5
  const small=!wide&&r.height<480,h=wide?min(r.height-24,620):r.height*(small?.64:.56),s=panel.style
  panel.classList.toggle('small',small)
  s.width=w+'px';s.maxHeight=h+'px';s.left=(wide?r.right-w-max(12,r.width*.03):r.left+8)+'px'
  s.top=wide?'':'auto';s.bottom=wide?'':innerHeight-r.bottom+8+'px'
  if(wide)s.top=r.top+max(12,(r.height-panel.offsetHeight)/2)+'px'
  zoom(place.u+(wide?(w/2+12)/r.width*broad/z:0),place.v+(wide?0:.26*heightScale/z),z)
 }
 function show(){
  if(!place)return
  if(!panel){
   panel=document.createElement('dialog');panel.id='teahouse';panel.setAttribute('aria-label','Get the tea')
   panel.innerHTML=`<style>
   #teahouse{box-sizing:border-box;margin:0;background:#fff7e6;color:#193c39;padding:21px 20px 12px;box-shadow:0 15px 55px #082e4066;border:1px solid #c79f5f;border-radius:22px;font:15px/1.4 system-ui;overflow:hidden}
   #teahouse[open]{display:flex;flex-direction:column}
   #teahouse::backdrop{background:#071e2e24}
   #teahouse h2{font:italic 30px/1.15 Georgia;margin:0 44px 2px 0;color:#173d3c}
   #teahouse>div{font:13px/1.4 system-ui;color:#6b5b3f;margin-right:44px}
   #teahouse section{flex:1 1 auto;min-height:58px;overflow:auto;overscroll-behavior:contain;margin-top:10px;outline-offset:-2px}
   #teahouse h3{letter-spacing:.09em;text-transform:uppercase;color:#805130;font:bold 13px system-ui;padding:11px 0 6px;margin:0}
   #teahouse section button{display:flex;align-items:center;gap:11px;border-radius:0;border:0;border-top:1px solid #dfd8c3;width:100%;text-align:left;padding:13px 4px;font:500 15px/1.4 system-ui;white-space:normal;height:auto;color:inherit;background:transparent;box-shadow:none;overflow-wrap:anywhere}
   #teahouse section span{font-size:23px;flex:none;width:30px;text-align:center}
   #teahouse section button:hover{background:#f3e8cc}
   #teahouse>button{position:absolute;right:16px;top:16px;width:40px;height:40px;padding:0;background:#e5ebdb;color:inherit;border:0;border-radius:50%;font-size:20px;line-height:1}
   #teahouse.small{padding:12px 16px 8px}
   #teahouse.small h2{font-size:24px}
   #teahouse.small>div{margin-right:0;font-size:12px}
   #teahouse.small section{margin-top:2px}
   #teahouse.small section button{padding:9px 2px}
   #teahouse.small>button{right:10px;top:10px}
   </style><h2>The Gossip Girls</h2><div></div><section tabindex="-1"></section>`
   const close=ownedButton('×',()=>panel.close());close.setAttribute('aria-label','Close')
   panel.prepend(close);list=panel.querySelector('section')
   panel.onclick=e=>{const r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()}
   panel.onkeydown=e=>e.stopPropagation()
   document.body.append(panel)
   window.addEventListener('resize',()=>{if(panel.open)settle()})
   panel.onclose=()=>{
    for(const c of hosts())if(c.plan&&c.state?.tea)c.plan.returnFrom={...c.state}
    const gone=leaving;leaving=false
    if(!gone&&!selected&&!picked&&!teaReplay.playing())reset()
   }
  }
  // The three who host the table, whether or not they have joined. Without them, neighbours do.
  for(const [i,s] of seats.entries())s.key=window.teaHosts?.[i]||castRole('tea'+(i+1))
  dismissCircle();reset();cache();draw();list.scrollTop=0
  const here=hosts()
  for(const s of streetScenes)if(s.members.some(m=>here.includes(m.person)))streetScenes.delete(s)
  if(!panel.open)panel.showModal()
  list.scrollTop=0;settle();clickChime()
  if(!reduced)panel.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:190})
 }
