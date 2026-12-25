// What the Tea needs from the server, for finished members only: who hosts the Gossip
// Girls' table, and the town's own songs. The songs come from places/own-songs.mjs. With
// none there, the Tea simply has no songs. Record keys never go out, only ids already seen.
import {songs as own} from './places/own-songs.mjs'
import {performs} from './concert.mjs'
export function teaDesk({songs=own}={}){
 const list=songs.filter(s=>/^[a-f0-9]{24}$/.test(s.id))
 // Never a child, nor anyone taken off the list, whatever their song's address.
 const may=r=>!!r&&!r.off&&r.claim!==false&&!r.original?.features?.little
 function dress(v,state,scenery){
  const here=new Map([...v.people,...v.locals||[]].filter(performs).map(p=>[p.id,p]))
  const idOf=key=>{const record=scenery?.record?.(key),phone=record&&scenery.holder?.(state,record)
   const id=state.members.find(m=>m.profile.name&&(m.character===key||phone&&m.phone===phone))?.id||scenery?.idOf?.(key)
   return here.has(id)?id:''}
  const hosts=(scenery?.records||[]).filter(r=>/^tea[123]$/.test(r.nature?.part||'')&&may(r)).sort((a,b)=>a.nature.part<b.nature.part?-1:1).map(r=>idOf(r.sourceKey)).filter(Boolean)
  if(hosts.length)v.teaHosts=hosts
  const out=list.map(({id,title,artist,choir,seconds,date})=>({id,title,artist:may(scenery?.record?.(artist))?idOf(artist):'',choir:!!choir,seconds,date})).filter(s=>s.artist)
  if(out.length)v.songs=out
 }
 return {dress,file(key,scenery){const s=list.find(s=>'/records/'+s.id+'.m4a'===key);return s&&may(scenery?.record?.(s.artist))?s.file:undefined}}
}
