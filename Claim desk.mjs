// Fixes a character that ended up with the wrong person, and can
// put everything back. The member keeps their account, plot, messages and
// friends throughout. Every correction is stored with the town.
import {randomUUID} from 'node:crypto'
import {check,keepDesigns} from './Shared Town/town.mjs'
const homeParts=['paint','roof','trimColor','shape','windows','grounds','finial','emblem','foundation','garden','structure','houseArt']
const looks=['name','style','house']
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null)
export function claimDesk(book){
 // Read each time, because the residents list can be refreshed while the town is open.
 const cast=new Proxy({},{get:(_,k)=>book.scenery[k]})
 const label=email=>email.startsWith('phone:')?'joined with a phone number':email
 // Their number says who they are, but someone else has that character.
 const mix=(id,has)=>{const n=book.phone?.friend(id);return n&&n!==has?' · their number is '+n+'’s':''}
 const member=(s,id)=>s.members.find(m=>m.phone===id)
 const draftOf=id=>book.accounts().find(([k])=>k===id)?.[1].draft||null
 const held=(s,id)=>cast.record(member(s,id)?.character)||(draftOf(id)?cast.matched(draftOf(id)):undefined)
 const shot=(s,id,draft=draftOf(id))=>{
  const m=member(s,id)
  return structuredClone({draft,character:m?.character||'',claim:m?.claim||null,...(m?Object.fromEntries(looks.map(k=>[k,m.profile[k]])):{})})
 }
 function commit(change){
  return book.correct(s=>{
   const result=change(s)
   s.version++
   return result
  })
 }
 function log(s,id,kind,record,before,draft){
  const list=s.corrections??=[]
  list.unshift({id:randomUUID(),at:Date.now(),account:id,kind,record:record.sourceKey,before,after:shot(s,id,draft)})
  if(list.length>20)list.length=20
 }
 return {
  list(){
   const s=book.world()
   return book.accounts().map(([id,{email}])=>({id,email:label(email)+mix(id,held(s,id)?.name),name:member(s,id)?.profile.name||'',character:held(s,id)?.name||''}))
  },
  free(){
   const s=book.world()
   return cast.records.filter(r=>r.sourceKey&&r.claim!==false&&!cast.holder(s,r)).map(r=>({key:r.sourceKey,name:r.name})).sort((a,b)=>a.name.localeCompare(b.name))
  },
  history(){
   const s=book.world(),emails=new Map(book.accounts().map(([id,v])=>[id,label(v.email)]))
   return (s.corrections||[]).map(c=>({id:c.id,at:c.at,kind:c.kind,undone:!!c.undone,email:emails.get(c.account)||'',character:cast.record(c.record)?.name||'a character'}))
  },
  release(id){
   return commit(s=>{
    const r=held(s,id),m=member(s,id)
    check(r,'That person isn’t holding a character.')
    const before=shot(s,id)
    if(m){
     // Undo the look only when we know what it replaced.
     if(m.claim?.before)Object.assign(m.profile,structuredClone(m.claim.before))
     else if(m.claim)m.profile.name=''
     delete m.character;delete m.claim
     m.updated=Date.now()
    }
    log(s,id,'release',r,before,null)
    return {account:id,draft:null}
   })
  },
  assign(id,key){
   return commit(s=>{
    const r=cast.record(key),m=member(s,id)
    check(r&&book.accounts().some(([k])=>k===id),'Choose a person and a character from the lists.')
    check(!cast.holder(s,r),'Someone already has that character. Release it first.',409)
    check(!held(s,id),'That person already has a character. Release it first.',409)
    const before=shot(s,id)
    let draft=null
    if(m?.profile.name){
     const was=structuredClone(m.profile)
     m.claim={at:Date.now(),before:structuredClone(Object.fromEntries(looks.map(k=>[k,m.profile[k]])))}
     const home=Object.fromEntries(homeParts.map(k=>[k,m.profile.style[k]]))
     m.profile.name=r.name
     m.profile.style=structuredClone({...r.style,...home})
     m.character=r.sourceKey;m.updated=Date.now()
     keepDesigns(m,was)
    }else draft={name:r.name,tags:r.tags,style:r.style,house:r.house,sourceKey:r.sourceKey}
    log(s,id,'assign',r,before,draft)
    return {account:id,draft}
   })
  },
  undo(which){
   return commit(s=>{
    const c=(s.corrections||[]).find(x=>x.id===which&&!x.undone)
    check(c,'That correction was already undone.',409)
    const id=c.account,m=member(s,id)
    check((m?.character||'')===c.after.character&&same(draftOf(id),c.after.draft),'This person’s character changed again since then. Undo the newer change first.',409)
    const r=c.before.character?cast.record(c.before.character):c.before.draft?cast.matched(c.before.draft):null
    const owner=r&&cast.holder(s,r)
    check(!owner||owner===id,'Someone else has that character now. Release it first.',409)
    let kept=false
    if(m){
     // Anything the member edited after the correction stays as they left it.
     for(const k of looks)if(k in c.before){
      if(!(k in c.after)||same(m.profile[k],c.after[k]))m.profile[k]=structuredClone(c.before[k])
      else kept=true
     }
     if(c.before.character)m.character=c.before.character
     else delete m.character
     if(c.before.claim)m.claim=structuredClone(c.before.claim)
     else delete m.claim
     m.updated=Date.now()
    }
    c.undone=Date.now()
    return {account:id,draft:c.before.draft,kept}
   })
  }
 }
}
