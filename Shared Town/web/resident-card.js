// What the small card on the map says about someone, for members and for people
// who haven't joined yet. No page, map or network needed: give it a resident and
// the viewer as the server sent them, and it returns a piece of HTML that takes
// its colours from the card around it ('' when there's nothing to add). With no
// viewer (null, someone not signed in) it only invites them to sign in.
//   residentCard(resident, viewer, {shared, alike, icon})
//   shared  interests they have in common, if the page has already matched them
//   alike   (a, b) => do two interests mean the same thing?
//   icon    interest => the interest with its picture
(root=>{
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const words=v=>(Array.isArray(v)?v:[]).filter(t=>typeof t==='string'&&t.trim())
 const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase()
 // The first sentence, cut at a word if it runs long.
 const short=(text,n=110)=>{
  const line=String(text||'').trim().split(/\n/)[0].match(/^.*?[.!?](?=\s+[\p{Lu}“"]|$)|^.+/u)?.[0]||''
  return line.length<=n?line:line.slice(0,n).replace(/\s+\S*$/,'').replace(/[,;:.]$/,'')+'…'
 }
 const chips=(list,icon)=>list.map(t=>'<span style="display:inline-block;margin:3px 4px 0 0;padding:2px 9px;border-radius:20px;border:1px solid '+'transparent;background:#ffdfa0;color:#122f37">'+esc(icon(t))+'</span>').join('')
 // Only what you share gets a badge.
 const row=(label,list,icon)=>list.length?'<div style="margin-top:4px"><b style="margin-right:7px;font-size:.9em">'+label+'</b>'+chips(list,icon)+'</div>':''
 root.residentCard=(p,viewer,{shared,alike=same,icon=t=>t}={})=>{
  if(!p)return ''
  // Someone looking around without signing in, whatever the page was sent.
  if(!viewer)return '<div class="residentCard"><p style="margin:5px 0 2px;line-height:1.4">Sign in to see what you have in common.</p></div>'
  // The server sends these details only to people who have finished joining.
  if(!viewer.name||p.id===viewer.id)return ''
  const tags=words(p.tags),both=(shared||tags.filter(t=>words(viewer.tags).some(k=>alike(t,k)))).slice(0,3)
  const rest=tags.filter(t=>!both.some(k=>alike(t,k))).slice(0,both.length?2:3)
  const line=short(p.bio)||short(words(p.work).slice(0,2).join(' · '))||short(p.service)
  const html=(line?'<p style="margin:5px 0 2px;line-height:1.4">'+esc(line)+'</p>':'')+row('You both like',both,icon)+(rest.length?'<div style="margin-top:6px"><b style="margin-right:7px;font-size:.9em">'+(both.length?'Also into':'Into')+'</b>'+rest.map(esc).join(', ')+'</div>':'')
  return html&&'<div class="residentCard">'+html+'</div>'
 }
})(globalThis)
