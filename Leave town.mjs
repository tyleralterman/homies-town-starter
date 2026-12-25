// Takes people out of a saved town for good. Put their email under "removed" in
// My town/town.json, and the town does this before it next opens.
// Goes: their sign-in, profile, photo, home, places, conversations, and anything else that points at them.
import {DatabaseSync} from 'node:sqlite'
import {existsSync,readdirSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
// Everything saved that names one of these ids, whatever feature saved it.
function scrub(v,gone){
 const points=x=>typeof x==='string'&&gone.some(id=>x===id||x.split(':').includes(id))
 const theirs=x=>points(x)||x&&typeof x==='object'&&!Array.isArray(x)&&Object.values(x).some(points)
 if(Array.isArray(v))return v.filter(x=>!theirs(x)).map(x=>scrub(x,gone))
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k,x])=>!points(k)&&!theirs(x)).map(([k,x])=>[k,scrub(x,gone)]))
 return v
}
// Someone's own profile is mostly their own words, and words are never a reason to delete it.
// Only entries in its lists that belong to a person who left are taken out.
function tidy(v,gone){
 const linked=x=>typeof x==='string'?gone.includes(x):!!x&&typeof x==='object'&&['id','from','to','with'].some(k=>gone.includes(x[k]))
 if(Array.isArray(v))return v.filter(x=>!linked(x)).map(x=>tidy(x,gone))
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>!gone.includes(k)).map(([k,x])=>[k,tidy(x,gone)]))
 return v
}
// Returns how many people were taken out, and the emails nobody here uses. Call only while the town is closed.
export function leave(dir,emails){
 const path=join(dir,'town.sqlite');if(!emails.length||!existsSync(path))return {left:0,missing:emails}
 const db=new DatabaseSync(path)
 let ids,missing
 try{
  db.exec('PRAGMA secure_delete=ON')
  const find=db.prepare('SELECT id FROM identities WHERE email=?');ids=emails.map(e=>find.get(e)?.id).filter(Boolean);missing=emails.filter(e=>!find.get(e))
  if(!ids.length)return {left:0,missing}
  const world=JSON.parse(db.prepare('SELECT json FROM state WHERE id=1').get().json),members=(world?.members||[]).filter(m=>ids.includes(m.phone)).map(m=>m.id),gone=[...ids,...members]
  const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t=>t.name))
  db.exec('BEGIN IMMEDIATE')
  try{
   if(world){
    const {members:all,...rest}=world
    const next={...scrub(rest,gone),members:all.filter(m=>!members.includes(m.id)).map(({id,phone,profile,...m})=>({id,phone,...scrub(m,gone),profile:tidy(profile,gone)}))}
    db.prepare('UPDATE state SET json=?,revision=revision+1 WHERE id=1').run(JSON.stringify(next))
   }
   for(const id of ids){db.prepare('DELETE FROM identities WHERE id=?').run(id);if(tables.has('sessions'))db.prepare('DELETE FROM sessions WHERE member=?').run(id)}
   for(const id of members){if(tables.has('sessions'))db.prepare('DELETE FROM sessions WHERE member=?').run(id);if(tables.has('photos'))db.prepare('DELETE FROM photos WHERE id=?').run(id)}
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  db.exec('VACUUM')
 }finally{db.close()}
 // Older saves still have them. The town makes a fresh one as soon as it opens.
 for(const f of readdirSync(dir))if(/^save-.*\.sqlite$/.test(f))unlinkSync(join(dir,f))
 return {left:ids.length,missing}
}
