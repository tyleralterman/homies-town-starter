// Private host only. One portable file holds the group world and its verified login mappings.
// Sign-ins are kept only as one-way fingerprints, never as usable tokens, and never in backups,
// so restoring one can't undo a sign-out. No verification codes, SMTP credentials or invite URLs belong here.
import {DatabaseSync} from 'node:sqlite'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {mkdirSync,chmodSync,existsSync,readdirSync,renameSync,unlinkSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

const base=join(homedir(),'Library','Application Support','Homies Studio','member-world')
export function openArchive(dir=base){
 mkdirSync(dir,{recursive:true,mode:0o700})
 chmodSync(dir,0o700)
 const path=join(dir,'town.sqlite')
 const backups=()=>readdirSync(dir).filter(n=>/^save-\d+-[0-9a-f-]+\.sqlite$/.test(n)).sort()
 const fresh=!existsSync(path)
 if(fresh&&backups().length)throw Error('Missing town. Restore a backup before hosting.')
 const db=new DatabaseSync(path)
 try{
  chmodSync(path,0o600)
  db.exec('PRAGMA synchronous=FULL; PRAGMA fullfsync=ON; PRAGMA journal_mode=DELETE; PRAGMA busy_timeout=2000')
  if(fresh)db.exec(`BEGIN IMMEDIATE;
   CREATE TABLE identities(id TEXT PRIMARY KEY NOT NULL,email TEXT UNIQUE NOT NULL,draft TEXT);
   CREATE TABLE state(id INTEGER PRIMARY KEY CHECK(id=1),json TEXT NOT NULL,revision INTEGER NOT NULL);
   INSERT INTO state VALUES(1,'null',0);
   PRAGMA user_version=1; COMMIT`)
  if(db.prepare('PRAGMA user_version').get().user_version!==1||db.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Check town archive version and integrity.')
  db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,member TEXT,expires INTEGER); CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY NOT NULL,photo TEXT NOT NULL); CREATE TABLE IF NOT EXISTS photo_place(beside INTEGER NOT NULL,turn INTEGER NOT NULL)')
  const accounts=()=>db.prepare('SELECT * FROM identities').all().map(({id,email,draft})=>[id,{email,...(draft?{draft:JSON.parse(draft)}:{})}])
  const ids=new Set(accounts().map(([id])=>id))
  const encode=d=>JSON.stringify({name:d.name,tags:d.tags,style:d.style,house:d.house,...(d.noRomance===true?{noRomance:true}:{}),...(d.sourceKey?{sourceKey:d.sourceKey}:{})})
  const insert=db.prepare('INSERT INTO identities VALUES(?,?,?)')
  function add(id,{email,draft}){
   insert.run(id,email,draft?encode(draft):null)
   ids.add(id)
  }
  const readdress=db.prepare('UPDATE identities SET email=? WHERE id=?')
  function email(id,address){if(readdress.run(address,id).changes!==1)throw Error('Unknown account.')}
  const row=()=>db.prepare('SELECT * FROM state WHERE id=1').get()
  let revision=row().revision,lastCopy=0
  function validate(world){
   if(!Array.isArray(world?.members)||!Number.isInteger(world.next)||world.members.some(m=>!ids.has(m.phone)||!m.profile))throw Error('Incomplete account data.')
   return world
  }
  // Photos can sit beside the town, not inside it. Every save writes the whole town again, and with
  // photos in it that takes the small server's disk half a second each time. They stay inside, where
  // earlier versions of the town look for them, until `handover.mjs photos-beside` moves them.
  // `photos-inside` puts them back. Either can run while the town is open.
  const photos=new Map(),place=db.prepare('SELECT beside,turn FROM photo_place')
  let turn
  function besideNow(){
   const p=place.get()||{beside:0,turn:0}
   if(p.turn!==turn){turn=p.turn;photos.clear();for(const r of db.prepare('SELECT id,photo FROM photos').all())photos.set(r.id,r.photo)}
   return !!p.beside
  }
  besideNow()
  const setPhoto=db.prepare('INSERT OR REPLACE INTO photos VALUES(?,?)'),dropPhoto=db.prepare('DELETE FROM photos WHERE id=?')
  // The mark is the time of the member's last edit. If an earlier version of the town ran in between
  // and they changed their profile there, that version's answer about the photo wins.
  const slim=world=>JSON.stringify({...world,members:world.members.map(m=>m.photo?{...m,photo:'',photoKept:m.updated}:m)})
  function read(){
   const r=row()
   if(!r.revision&&r.json==='null')return null
   const world=validate(JSON.parse(r.json))
   for(const m of world.members){
    if(!m.photo&&m.photoKept!==undefined&&m.photoKept===m.updated)m.photo=photos.get(m.id)||''
    delete m.photoKept
   }
   return world
  }
  // The town and its photos change together or not at all. Call inside a transaction.
  function put(world,at){
   validate(world)
   const beside=besideNow()
   if(write.run(beside?slim(world):JSON.stringify(world),at).changes!==1)throw Error('Another host has saved this world. Reopen it.')
   if(!beside)return ()=>{}
   const now=new Map(world.members.filter(m=>m.photo).map(m=>[m.id,m.photo]))
   for(const [id,photo] of now)if(photos.get(id)!==photo)setPhoto.run(id,photo)
   for(const id of photos.keys())if(!now.has(id))dropPhoto.run(id)
   return ()=>{photos.clear();for(const [id,photo] of now)photos.set(id,photo)}
  }
  function backup(){
   const now=Date.now(),file=join(dir,'save-'+now+'-'+randomUUID()+'.sqlite')
   db.prepare('VACUUM INTO ?').run(file+'.tmp')
   chmodSync(file+'.tmp',0o600)
   const copy=new DatabaseSync(file+'.tmp')
   try{copy.exec('DELETE FROM sessions; VACUUM')}finally{copy.close()}
   renameSync(file+'.tmp',file)
   lastCopy=now
   for(const old of backups().slice(0,-12))unlinkSync(join(dir,old))
   return file
  }
  function maybeBackup(){
   if(Date.now()-lastCopy>=3600000){
    try{backup()}catch{console.error('Backup failed. Check available disk space. The main save is on disk.')}
   }
  }
  const write=db.prepare('UPDATE state SET json=?,revision=revision+1 WHERE id=1 AND revision=?')
  function save(world){
   let done
   db.exec('BEGIN IMMEDIATE')
   try{done=put(world,revision);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
   done();revision++
   maybeBackup()
  }
  // A host correction changes the login match and the world together or not at all.
  const redraft=db.prepare('UPDATE identities SET draft=? WHERE id=?')
  function correct(world,id,draft){
   let done
   db.exec('BEGIN IMMEDIATE')
   try{
    if(redraft.run(draft?encode(draft):null,id).changes!==1)throw Error('Unknown account.')
    done=put(world,revision)
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');throw e}
   done();revision++
   maybeBackup()
  }
  // One-time, atomic import of a running in-memory pilot. Never replace a saved town.
  function seed(world,records){
   if(revision||ids.size)throw Error('Town already exists.')
   let done
   db.exec('BEGIN IMMEDIATE')
   try{
    for(const [id,record] of records)add(id,record)
    done=put(world,0)
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');ids.clear();throw e}
   done()
   revision=1
   backup()
  }
  if(read())backup()
  return {accounts,add,email,read,save,correct,seed,backup,logins:db,close:()=>db.close()}
 }catch(error){db.close();throw error}
}
