// A concert that takes over the Town Green for a set time: one headliner, a band of
// neighbours who take turns, and a crowd that comes and goes. The server says who and
// when. Every map works out the rest from the same clock (original/own-concert.js),
// so everyone at the concert hears and sees the same moment.
//
// - What is on comes from places/own-concert.mjs. With nothing there, none of this runs.
// - The band is picked from what people's own profiles say they play or sing, read
//   through detailsOf in behaviors.mjs. Nobody's words are sent on, only their ids.
// - Children, anyone who asked for simple play and anyone off the town never take part.
// - Only finished members are sent any of it, and only they can fetch the song.
import {createHash} from 'node:crypto'
import {createReadStream,statSync} from 'node:fs'
import {detailsOf} from './behaviors.mjs'
import {concert as own} from './places/own-concert.mjs'
export const performs=p=>!!p&&typeof p.id==='string'&&!!p.name&&p.fixed!==true&&p.child!==true&&p.quiet!==true&&!p.off&&!p.out&&!p.disabled
const roll=s=>createHash('sha256').update(s).digest().readUInt32BE(0)/4294967296
const plays=/guitar|piano|keyboardist|\bbass(ist)?\b|\bdrum|percussion|violin|fiddle|\bcell(o|ist)\b|musician|music (produc|teach)|compos(er|ing)|songwrit|making music/
const sings=/\bsing(er|ing)?\b|vocalist|\bopera\b|\bchoir\b|choral|songwrit|\brapp(er|ing)\b/
// Each part, and who suits it, best first.
const parts=[
 ['guitar',[/guitar/,/songwrit|\bbass(ist)?\b/,plays]],
 ['drums',[/\bdrum|percussion/,/musician|music produc|making music|\bbass(ist)?\b/,plays]],
 ['organ',[/piano|pianist|keyboard|organist/,/compos(er|ing)|music (produc|teach)|violin|\bcell(o|ist)\b|choral|conduct/,plays]],
 ['voice',[sings]],['voice',[sings]],['voice',[sings]]
]
const fond=/music|\bsing|guitar|piano|violin|cello|\bdrum|concert|\bdj\b|songwrit|choir|\bdanc|tango|salsa|zouk|5 ?rhythms|festival|part(y|ies)\b/
export function lineup(id,people){
 const cast=people.filter(performs).map(p=>({id:p.id,words:detailsOf(p),luck:roll(id+' '+p.id)})).sort((a,b)=>a.luck-b.luck)
 const does=(c,re)=>c.words.some(d=>['work','skill','project','interest'].includes(d.kind)&&re.test(d.text.toLowerCase()))
 // Three people is enough for a part to change hands. Below that, look a little wider.
 const band=parts.map(([part,tests])=>{const ids=[];for(const re of tests){if(ids.length>=3)break;for(const c of cast)if(!ids.includes(c.id)&&does(c,re))ids.push(c.id)}return {part,ids:ids.slice(0,24)}})
 const crowd=[...cast.filter(c=>does(c,fond)),...cast.filter(c=>!does(c,fond))].slice(0,84).map(c=>c.id)
 return {band,crowd}
}
export function concertDesk({concert=own,now=Date.now}={}){
 let fresh=null
 const live=()=>!!concert&&now()>=concert.start&&now()<concert.end
 // `people` is read at most every few seconds, however many are watching.
 function forMember(people,leadId){
  if(!live())return undefined
  const at=now()
  if(!fresh||at-fresh.at>8000||at<fresh.at){
   const list=people(),lead=leadId(concert.lead)
   fresh={at,lead:list.some(p=>p.id===lead&&performs(p))?lead:'',...lineup(concert.id,list.filter(p=>p.id!==lead))}
  }
  // Without the headliner there is no show.
  if(!fresh.lead)return undefined
  const {start,end,title,cycle}=concert
  return {start,end,now:at,title,cycle,lead:fresh.lead,band:fresh.band,crowd:fresh.crowd}
 }
 const score=()=>live()?concert.score:null
 const song=()=>live()?concert.song:null
 return {forMember,score,song}
}
// Phones ask for a song in pieces, and iPhones won't play one that can't be.
export function sendSong(req,res,file){
 const {size}=statSync(file),m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'')
 res.setHeader('Content-Type','audio/mp4');res.setHeader('Accept-Ranges','bytes');res.setHeader('Cache-Control','private, max-age=86400')
 let from=0,to=size-1
 if(m&&(m[1]||m[2])){
  if(m[1]){from=Number(m[1]);if(m[2])to=Math.min(to,Number(m[2]))}else from=Math.max(0,size-Number(m[2]))
  if(from>to||from>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
  res.writeHead(206,{'Content-Range':'bytes '+from+'-'+to+'/'+size,'Content-Length':to-from+1})
 }else res.writeHead(200,{'Content-Length':size})
 const file_=createReadStream(file,{start:from,end:to});file_.on('error',()=>res.destroy());res.on('close',()=>file_.destroy());file_.pipe(res)
}
