// Small views shared by the map and the profile sheet. No stored data here.
window.TownUI=(()=>{
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const symbols=[
  [/poetry|poem|poet\b/i,'🪶'],[/tea\b/i,'🫖'],[/somatic|massage|bodywork/i,'👐'],[/spirituality/i,'🕯️'],[/novel|fiction/i,'📚'],[/philosoph/i,'🏛️'],[/climate/i,'🌍'],[/ballet/i,'🩰'],[/rowing/i,'🚣'],[/theater|theatre|clown|puppet/i,'🎭'],[/robot/i,'🤖'],[/photogra/i,'📷'],
  [/dance|rhythms|tango|salsa|butoh|gaga|contact improv/i,'💃'],[/music|choir|sing|guitar|dj|piano/i,'🎵'],
  [/cinema|film|movie/i,'🎬'],[/psycholog|mind|conscious/i,'🧠'],[/meditat|yoga|spiritual|contemplat/i,'🧘'],
  [/playful|humou?r|silly|comedy/i,'😄'],[/game|magic:|chess/i,'🎲'],[/theat|acting|perform/i,'🎭'],
  [/commun|host|gather/i,'🤝'],[/teach|educat|class/i,'🎓'],[/paint|art|craft|illustrat/i,'🎨'],
  [/book|read|fiction|literature/i,'📚'],[/poe|writ|essay/i,'✍️'],[/software|tech|code|engineering|^AI$/i,'💻'],
  [/gard|plant|natur|climate/i,'🌿'],[/photo/i,'📷'],[/cook|food|bak/i,'🥐'],[/tea|coffee/i,'☕'],
  [/walk|hik|run|sport/i,'👟'],[/scien|research/i,'🔬'],[/travel/i,'🗺️'],[/design/i,'✏️'],[/found|startup/i,'🚀']
 ]
 const icon=s=>symbols.find(([rx])=>rx.test(s))?.[1]||'✦'
 function interests(list,limit=3,label='In common with you'){
  if(!list?.length)return ''
  const chips=a=>a.map(t=>'<span class="htChip"><span aria-hidden="true">'+icon(t)+'</span>'+esc(t)+'</span>').join('')
  return '<section class="htShared"><b>'+esc(label)+'</b><div class="htTray">'+chips(list.slice(0,limit))+(list.length>limit?'<details><summary aria-label="More interests">+'+(list.length-limit)+'</summary>'+chips(list.slice(limit))+'</details>':'')+'</div></section>'
 }
 const items={
  gift:[['mixtape','📼','Mixtape'],['cake','🍰','Cake'],['crystal','🔮','Crystal ball'],['book','📖','Book'],['plant','🪴','Plant'],['tea','🫖','Tea set']],
  prank:[['confetti','🎉','Confetti','Pop a shower of confetti'],['ducks','🦆','Duck parade','Send a parade of ducks'],['rain','☂️','Rain cloud','Make it rain on one person']]
 }
 const item=(type,id)=>items[type].find(a=>a[0]===id)||items[type][0]
 function choices(type){
  return '<fieldset class="htTools"><legend class="htSr">Choose a '+type+'</legend>'+items[type].map(([key,emoji,name,hint],i)=>'<label title="'+(hint||name)+'"><input type="radio" name="choice" value="'+key+'" '+(i?'':'checked')+'><span aria-hidden="true">'+emoji+'</span>'+name+'</label>').join('')+'</fieldset>'+(type==='gift'?'<label class="htNote">Add a note <small>Optional</small><input name="note" maxlength="100" autocomplete="off" placeholder="A little something for you…"></label>':'')
 }
 function actions(host,handlers){
  const bar=host.ownerDocument.createElement('div');bar.className='htActions'
  for(const [k,label,emoji] of [['wassup','Say wassup','👋'],['gift','Gift','🎁'],['prank','Prank','🎉']]){
   if(!handlers[k])continue
   const button=host.ownerDocument.createElement('button')
   button.type='button';button.innerHTML='<span aria-hidden="true">'+emoji+'</span>'+label
   button.onclick=handlers[k];bar.append(button)
  }
  host.append(bar)
 }
 function observatory(count=0){
  let stars=''
  for(const [i,[x,y]] of [[23,35],[39,21],[53,29],[68,16],[78,33],[80,55],[18,54],[35,47]].entries()){
   stars+='<path transform="translate('+x+' '+y+') scale('+(i<count?.92:.55)+')" d="M0 -6L1.5 -1.5L6 0L1.5 1.5L0 6L-1.5 1.5L-6 0L-1.5 -1.5Z" fill="'+(i<count?'#ffcb61':'#e3f4f6')+'"/>'
  }
  return '<svg class="htSky" viewBox="0 0 100 108" aria-hidden="true"><path fill="#183955" d="M4 98V48a46 46 0 0 1 92 0v50Z"/><path d="M4 76Q42 51 96 74V98H4Z" fill="#26616f"/><path d="M4 87Q48 65 96 81V98H4Z" fill="#398579"/><path fill="none" stroke="#78afc2" stroke-width=".8" d="M23 35L39 21L53 29L68 16L78 33"/>'+stars+'<g stroke-linecap="round" stroke-linejoin="round"><path d="M33 94L47 67L62 94M47 67V92" stroke="#10273c" fill="none" stroke-width="4"/><g transform="rotate(-30 48 58)"><path d="M18 58H49" stroke="#ffe7ac" stroke-width="6"/><path d="M29 53L72 49V67L29 63Z" fill="#ee9051" stroke="#123343" stroke-width="2"/><path d="M37 55V62M67 52V64" stroke="#ffd676" stroke-width="5"/><path d="M73 50V66" stroke="#b0ece6" stroke-width="5"/></g><circle cx="47" cy="66" r="5" fill="#ffdb87" stroke="#132c41" stroke-width="2"/></g></svg>'
 }
 return {icon,interests,actions,item,choices,observatory}
})()
