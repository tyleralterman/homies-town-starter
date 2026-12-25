// Host only. Finds the ready-made pictures for the Homies page. Web addresses come
// from the picture itself, so they never reveal a source key.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
// Picture folder to the field a visitor's page reads.
const kinds={avatar:'figure',photo:'photo',home:'homePic'}
export const shelf=join(homedir(),'Library','Application Support','Homies Studio','pictures')
export function pictures(cast,dir=shelf){
 const files=new Map(),of=new Map()
 for(const r of cast){
  if(!/^[a-z]+\d+$/.test(r.sourceKey||''))continue
  const set={}
  for(const [k,field] of Object.entries(kinds))try{
   const data=readFileSync(join(dir,k,r.sourceKey+'.webp')),url='/pic/'+createHash('sha256').update(k).update(data).digest('hex').slice(0,24)+'.webp'
   files.set(url,{data,key:r.sourceKey,field});set[field]=url
  }catch{}
  of.set(r.sourceKey,set)
 }
 return {file:url=>files.get(url),of:r=>of.get(r.sourceKey)||{}}
}
