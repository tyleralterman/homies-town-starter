// Homes and the people who share them. The rules: each
// member adds their own, and only signed-in members see them. Nothing comes from
// the original town's records.
// It is checked here on the server, so nothing hidden ever reaches a browser.
// Set visibleTo to 'me' to show homes and housemates to nobody but their owner.
export const households={visibleTo:'members'}
const text=(v,n)=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,n):''
const same=(a,b)=>text(a,50).toLowerCase().replaceAll('’',"'")===text(b,50).toLowerCase().replaceAll('’',"'")
const living=(s,id)=>s.members.find(p=>p.id===id&&p.profile.name&&!p.disabled)
const joined=(s,key,scenery)=>{
 const r=scenery?.record?.(key),phone=r&&scenery.holder(s,r)
 return s.members.find(p=>p.profile.name&&!p.disabled&&(p.character===key||phone&&p.phone===phone))
}
// What a browser sends names people by their id in town. Source keys are only
// ever looked up here: one sent by a browser is ignored.
export function cleanHomes(s,m,homes,scenery){
 if(!Array.isArray(homes))return []
 return homes.slice(0,5).map((h,i)=>{
  const seen=new Set(),people=[]
  for(const w of Array.isArray(h?.with)?h.with.slice(0,20):[]){
   const id=text(w?.id,60),name=text(w?.name,48),record=id.startsWith('local-')?scenery?.recordOf?.(id):null
   if(id===m.id)continue
   const found=living(s,id),saved=found?{id,name:found.profile.name}:record?.sourceKey?{key:record.sourceKey,name:record.name}:name?{name}:null
   const mark=saved&&(saved.id||saved.key||saved.name.toLowerCase())
   if(saved&&!seen.has(mark)&&people.length<12){seen.add(mark);people.push(saved)}
  }
  return i===0?{main:true,with:people}:{name:text(h?.name,50),with:people}
 }).filter(h=>h.main||h.name||h.with.length)
}
// Records say which homes someone has. The first home is always the one on the map.
function fromRecord(p,record){
 const first={main:true,with:[]},rest=[]
 for(const h of record.lives.homes){
  if(h.name&&same(h.name,p.house))first.with=h.with
  else rest.push(h)
 }
 return [first,...rest]
}
function present(s,owner,homes,own,scenery){
 return homes.map(h=>({...(h.main?{main:true}:{name:h.name||''}),with:h.with.flatMap(w=>{
  const m=w.id?living(s,w.id):w.key?joined(s,w.key,scenery):null
  // People who hide their homes, or take themselves off this list, stay off it.
  // The person who wrote the list still sees them, marked.
  if(m){
   // Nor does anyone who blocked the person whose list it is, or was blocked by them.
   const off=m.profile.homesHidden||m.offHomes?.includes(owner.id)||m.blocked?.includes(owner.id)||owner.blocked?.includes(m.id)
   return off&&!own?[]:[{id:m.id,name:m.profile.name,...(off?{off:true}:{})}]
  }
  const id=w.key&&scenery?.idOf?.(w.key),name=id?scenery.record(w.key).name:w.name
  return name?[{...(id?{id}:{}),name}]:[]
 })})).filter(h=>h.main||h.name||h.with.length)
}
// The homes one member may see on another member's profile, or undefined.
export function memberHomes(s,viewer,p,scenery,rules=households){
 const own=viewer.id===p.id
 if(!own&&(rules.visibleTo!=='members'||!viewer.profile.name||p.profile.homesHidden))return
 const record=p.profile.homes?null:scenery?.records?.find(r=>r.lives&&joined(s,r.sourceKey,scenery)===p)
 const homes=p.profile.homes||record&&fromRecord(p.profile,record)
 return homes?present(s,p,homes,own,scenery):undefined
}
// Is this member named on that list, and have they taken themselves off it?
export function onList(s,m,p,scenery){
 if(m.offHomes?.includes(p.id))return 'off'
 const homes=memberHomes(s,m,p,scenery)
 return homes?.some(h=>h.with.some(w=>w.id===m.id))?'on':undefined
}
// Only these fields of a household ever go into the residents list.
export const publicLives=v=>v?.homes?{lives:{homes:v.homes.map(h=>({name:text(h.name,50),with:h.with.map(w=>w.key?{key:w.key,name:text(w.name,48)}:{name:text(w.name,48)})}))}}:{}
