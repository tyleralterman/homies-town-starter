// The people already in the host's town live on the shared map
// until they join. They show every group
// visitor their name, avatar and home, and then their interests, work and what
// they offer from the approved lists in Friendly facts.mjs, plus their photo
// and pictures of their avatar and home. Nothing else ever
// leaves this file: no source keys, notes, addresses or relationships. Homes and
// housemates go through Shared Town/households.mjs.
import {publicLook} from './Shared Town/original/looks.mjs'
import {privateCandidates} from './Email invitations.mjs'
import {publicFacts} from './Friendly facts.mjs'
import {pictures} from './Homie pictures.mjs'
import {homePlot,freePlots,farPlots} from './Shared Town/places/index.mjs'
import {style,check,takenPlots,landReach} from './Shared Town/town.mjs'
import {behaviorsFor} from './Shared Town/behaviors.mjs'
export const folded=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
export function scenery(mail,records=privateCandidates(),shelf){
 // A fixed order keeps everyone at the same address after a restart.
 // Shuffled, because plots, ids and lists all follow it and source keys hint at groups.
 const place=r=>String(r.order||r.sourceKey)
 const cast=records.slice().sort((a,b)=>place(a).localeCompare(place(b)))
 const pics=pictures(cast,shelf)
 // Only what the card already shows decides what someone gets up to.
 const acts=r=>{const facts=publicFacts(r.friendly);return r.off?{}:{behaviors:behaviorsFor({...facts,fixed:r.claim===false},r.savedBehaviors)}}
 // Where the face is, kept only while the photo it was measured on is still the one shown.
 const closer=r=>r.faceAt&&r.faceAt.url===pics.of(r).photo?{faceAt:r.faceAt.at}:{}
 const cards=cast.map(r=>({name:r.name,house:r.house||'',style:style(r.style),...(publicLook(r.original)?{original:publicLook(r.original)}:{}),...(r.nature?{nature:r.nature}:{}),...(r.noRomance===true?{noRomance:true}:{}),...(['perfume','food','books','studio','art','help'].includes(r.stall)?{stall:r.stall}:{}),...publicFacts(r.friendly),...(r.claim===false?{fixed:true}:{}),...acts(r),...pics.of(r),...closer(r)}))
 const accounts=()=>mail.accounts?.()||[]
 // Email matches made before source keys were stored only recorded a name.
 const isMatch=(draft,r)=>!!draft&&(draft.sourceKey?draft.sourceKey===r.sourceKey:draft.name===r.name)
 // One rule decides whether a character is spoken for, wherever it is asked.
 const holder=(state,r)=>(r.sourceKey&&state.members.find(p=>p.character===r.sourceKey)?.phone)||
  accounts().find(([,v])=>isMatch(v.draft,r))?.[0]||''
 function lots(state){
  const used=takenPlots(state),out=new Map(),late=[]
  const here=new Set(state.members.filter(p=>p.profile.name).map(p=>p.phone))
  // Whoever joined as this character already has a plot of their own.
  const waiting=cast.map((r,i)=>i).filter(i=>!here.has(holder(state,cast[i])))
  // Once drawn somewhere, a home stays there until its owner joins. See keep.
  for(const i of waiting){
   const plot=state.homes?.[cast[i].sourceKey]
   if(Number.isInteger(plot)&&!used.has(plot)){used.add(plot);out.set(i,plot)}
  }
  waiting.forEach(i=>{
   if(out.has(i))return
   const plot=homePlot(171-i)
   if(i>171||used.has(plot))return late.push(i)
   used.add(plot);out.set(i,plot)
  })
  let n=171
  for(const i of late){
   while(n>=0&&used.has(homePlot(n)))n--
   if(n<0){
    // Every home plot is taken, so borrow one nobody has built a venue on.
    // After those comes the new land.
    const spare=[...freePlots,...farPlots].find(p=>!used.has(p))
    if(spare===undefined)break
    used.add(spare);out.set(i,spare);continue
   }
   used.add(homePlot(n));out.set(i,homePlot(n))
  }
  return out
 }
 const draw=(state,m)=>{
  if(!m.profile.name)return []
  const here=state.members.filter(p=>p.profile.name)
  const names=new Set(here.map(p=>folded(p.profile.name)))
  const phones=new Set(here.map(p=>p.phone))
  const plots=lots(state)
  return cast.flatMap((r,i)=>{
   // Someone who started fresh under the same name shouldn't meet a double.
   // This only affects scenery. It never transfers a character.
   if(r.off||!plots.has(i)||phones.has(holder(state,r))||names.has(folded(r.name))||process.env.TOWN_MAP==='old'&&plots.get(i)>=farPlots[0])return []
   return [{id:'local-'+i,...cards[i],plot:plots.get(i),local:true}]
  })
 }
 // Before sign-in, a child is never shown, and neither is a photo nobody checked for children.
 const forVisitors=(r,field,url)=>r.claim!==false&&!r.off&&(field!=='photo'||r.openPhoto===url)
 // Someone who joined without claiming their character, and hasn't agreed to be seen, may
 // still be on the map as that character. Anyone sharing their first name is held back.
 const first=n=>folded(String(n).trim().split(/\s+/)[0])
 const mayBe=(state,r)=>state.members.some(m=>m.profile.name&&!m.character&&(m.lookAround!==true||m.out)&&first(m.profile.name)===first(r.name))
 draw.visitors=state=>draw(state,{profile:{name:'\u0000'}}).filter(p=>forVisitors(draw.recordOf(p.id))&&!mayBe(state,draw.recordOf(p.id))).map(p=>forVisitors(draw.recordOf(p.id),'photo',p.photo)?p:{...p,photo:''})
 // Anyone who joined can find their own character, by email or by a number that isn't on the owner's list.
 // A number on the list already says who they are.
 const eligible=m=>mail.emailEnabled&&!m.character&&!mail.preview(m.phone)&&!mail.phone?.listed(m.phone)
 draw.eligible=eligible
 // Pictures stop once someone moves in, because their profile is then their own.
 draw.picture=(state,m,url,visiting=false)=>{
  // Before finishing their own profile, people see faces but not homes.
  const found=(m||visiting)&&pics.file(url),file=found&&(visiting||m.profile.name||eligible(m)&&found.field!=='homePic')&&found
  const r=file&&cast.find(r=>r.sourceKey===file.key)
  return file&&!holder(state,r)&&(!visiting||forVisitors(r,file.field,url)&&!mayBe(state,r))?file.data:null
 }
 // Someone who joined and added no photo keeps the one the town already showed of them.
 // Signed-in friends only: Look around never asks for this.
 draw.photoFor=m=>{
  const draft=m.character?null:mail.preview?.(m.phone),r=m.character?draw.record(m.character):draft&&draw.matched(draft)
  if(!r||r.off||r.claim===false)return null
  const url=pics.of(r).photo,file=url&&pics.file(url)
  return file?{data:file.data,v:url.slice(5,17),...closer(r)}:null
 }
 draw.records=cast
 draw.recordOf=id=>{const r=/^local-\d+$/.test(id)?cast[Number(id.slice(6))]:undefined;return r?.off?undefined:r}
 draw.idOf=key=>{const i=cast.findIndex(r=>r.sourceKey&&r.sourceKey===key);return i<0?'':'local-'+i}
 draw.holder=holder
 draw.sameFirst=(m,r)=>!m.character&&first(m.profile.name)===first(r.name)
 draw.record=key=>cast.find(r=>r.sourceKey&&r.sourceKey===key)
 draw.matched=draft=>cast.find(r=>isMatch(draft,r))
 // Moving in for the first time, a friend's home stays where neighbours saw it. This is that home,
 // for someone who chose their character or whose number or email is on the list.
 draw.home=(state,m)=>{
  const mine=m.character?null:accounts().find(([id])=>id===m.phone)?.[1].draft
  const i=m.character?cast.findIndex(r=>r.sourceKey===m.character):mine?cast.findIndex(r=>isMatch(mine,r)):-1
  return i<0||cast[i].off?undefined:lots(state).get(i)
 }
 // Homes being kept, including the blank places of people taken off.
 draw.held=state=>[...lots(state).values()]
 // Written into every save, so no home moves whoever joins, leaves or builds later.
 draw.keep=state=>{
  const at=lots(state),homes={...state.homes}
  cast.forEach((r,i)=>{if(!r.sourceKey)return;if(at.has(i))homes[r.sourceKey]=at.get(i);else delete homes[r.sourceKey]})
  state.homes=homes;state.reach=landReach(state,[...at.values()])
 }
 draw.search=(s,m,b)=>{
  check(eligible(m),'Already matched.',409)
  const q=folded(String(b.query||'').slice(0,64))
  if(!q)return []
  return cast.filter(r=>r.sourceKey&&r.claim!==false&&folded(r.name).includes(q)&&!holder(s,r)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,8).map(r=>{
   // Pictures tell apart people who share a name. Facts wait until someone has joined.
   const {figure,photo}=pics.of(r)
   return {id:r.id,name:r.name,...(figure?{figure}:{}),...(photo?{photo}:{})}
  })
 }
 draw.choose=(s,m,id)=>{
  const r=typeof id==='string'&&id.startsWith('local-')?cast[Number(id.slice(6))]:cast.find(r=>r.id===id)
  // The same person pressing Finish twice is not a conflict.
  if(r?.sourceKey&&m.character===r.sourceKey)return r
  check(eligible(m)&&r?.sourceKey&&r.claim!==false&&!holder(s,r),'Someone just claimed this character. Choose another or start fresh.',409)
  return r
 }
 return draw
}
