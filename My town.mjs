// Reads the two files that make a town yours: My town/town.json and My town/friends.json.
// Both stay on your computer. Git ignores them, so they can't end up in your public copy.
import {readFileSync,existsSync,copyFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve,sep} from 'node:path'
import {alsoAllow,friendlyFacts} from './Friendly facts.mjs'
import {style} from './Shared Town/town.mjs'
import {options} from './Shared Town/workshop/studio.mjs'
export const home=fileURLToPath(new URL('./My town/',import.meta.url))
const stop=why=>{throw Object.assign(Error(why),{plain:true})}
const read=(dir,file)=>{
 try{return JSON.parse(readFileSync(join(dir,file),'utf8'))}
 catch(e){stop(e.code==='ENOENT'?'My town/'+file+' is missing. Run npm start once on your computer to make it.':'My town/'+file+' has a typo: '+e.message)}
}
// The first run makes your two files from the examples. It never replaces them.
export function firstRun(dir=home){
 return ['town','friends'].filter(n=>!existsSync(join(dir,n+'.json'))&&!copyFileSync(join(home,n+'.example.json'),join(dir,n+'.json')))
}
const words=(v,who,field,n=48)=>{
 if(v===undefined)return []
 if(!Array.isArray(v)||v.some(w=>typeof w!=='string'))stop(who+': '+field+' must be a list, like ["Tea", "Chess"].')
 const out=v.map(w=>w.trim()).filter(Boolean),long=out.find(w=>w.length>n)
 if(long)stop(who+': "'+long.slice(0,30)+'…" in '+field+' is too long. Use '+n+' letters or fewer.')
 return out
}
export function town(dir=home,env=process.env){
 const t=read(dir,'town.json'),name=String(t.name||'').trim()
 if(!name||name.length>40||/[<>"'&\\{}`$]/.test(name))stop('Give your town a name of 40 letters or fewer in My town/town.json, without quotes or symbols like < and &.')
 const address=String(env.TOWN_ADDRESS||t.address||(env.FLY_APP_NAME?'https://'+env.FLY_APP_NAME+'.fly.dev':'')).trim().replace(/\/+$/,'')
 if(address&&(!URL.canParse(address)||new URL(address).origin!==address||!address.startsWith('https://')))stop('The address in My town/town.json should look like https://my-town.fly.dev')
 const host=String(t.host||'').trim()
 if(host.length>40||/[<>"'&\\{}`$]/.test(host))stop('Use a plain first name for host in My town/town.json.')
 const removed=t.removed===undefined?[]:t.removed
 if(!Array.isArray(removed)||removed.some(e=>typeof e!=='string'||!e.includes('@')))stop('"removed" in My town/town.json must be a list of emails, like ["juno@example.invalid"].')
 return {name,removed:removed.map(e=>e.trim().toLowerCase()),host:host||'Your host',address,lookAround:t.lookAround===true,weather:t.weather!==false}
}
const hairs=['curls','short','bob','crop','long','straight','ringlets','tight crop','bald','loose','long curls','short curls','neck curls']
const paints=['#f3dfb4','#eba56a','#e9b9a4','#c9d8b0','#a9cfcb'],roofs=['#20746a','#a13f3f','#2f4f8f','#7a4a8c','#b8772e'],shirts=['#267874','#ff9a46','#ca5379','#2f4f8f'],skins=['#713c30','#ae613b','#ce815a','#f2ad88','#f2bd98']
const choice=(v,list,who,what)=>v===undefined?undefined:list.includes(v)?v:stop(who+': '+what+' can be '+list.join(', ')+'.')
const colour=(v,who,what)=>v===undefined?undefined:/^#[a-f0-9]{6}$/i.test(v)?v:stop(who+': '+what+' needs a colour like #20746a.')
// A friend's key never changes unless their name or id does, so nobody loses a claimed character.
export const keyOf=id=>'f'+BigInt('0x'+createHash('sha256').update(id).digest('hex').slice(0,14))
export function friends(dir=home){
 const list=read(dir,'friends.json')
 if(!Array.isArray(list)||!list.length)stop('My town/friends.json needs a list with at least one friend.')
 if(list.length>172)stop('The list can start with up to 172 friends, and yours has '+list.length+'. More people can still join with your link.')
 const seen=new Set()
 return list.map((f,i)=>{
  const name=typeof f?.name==='string'?f.name.trim():''
  if(!name||name.length>48)stop('Friend number '+(i+1)+' in My town/friends.json needs a name of 48 letters or fewer.')
  const id=String(f.id||name.toLowerCase()).trim()
  if(seen.has(id))stop('Two friends are called '+name+'. Give one of them an "id", such as "id": "'+name.toLowerCase().split(' ')[0]+'-2".')
  seen.add(id)
  const key=keyOf(id),n=parseInt(key.slice(-6),10),look=f.look||{},house=f.house||{},child=f.child===true
  const tags=words(f.interests,name,'interests',32),work=words(f.work,name,'work'),offers=words(f.offers,name,'offers'),communities=words(f.communities,name,'communities')
  alsoAllow({interests:tags,work,offers,communities})
  const email=typeof f.email==='string'?f.email.trim().toLowerCase():''
  if(email&&!/^[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(email))stop(name+': that email address doesn’t look right.')
  let photo=''
  if(f.photo!==undefined){
   photo=resolve(dir,'photos',String(f.photo))
   if(!photo.startsWith(resolve(dir,'photos')+sep)||!existsSync(photo))stop(name+': there is no picture called '+f.photo+' in My town/photos.')
  }
  return {id:'friend-'+key,sourceKey:key,order:String(i).padStart(3,'0'),name,tags,house:typeof house.name==='string'?house.name.trim().slice(0,50):'',email,photo,
   // Children are never claimable, never in a love story and never shown before sign-in.
   ...(child?{claim:false}:{}),...(child||f.noRomance===true?{noRomance:true}:{}),
   friendly:friendlyFacts({Interests:tags,Roles:work,Skills:offers,Communities:communities},[],{bio:f.bio,know:f.know}),
   style:style({look:Number.isInteger(look.outfit)?look.outfit:n%30,
    style:choice(look.hair,hairs,name,'hair')??hairs[n%hairs.length],locks:colour(look.hairColor,name,'hairColor'),
    skin:colour(look.skin,name,'skin')??skins[n%skins.length],shirt:colour(look.shirt,name,'shirt')??shirts[n%shirts.length],
    glasses:look.glasses===true,beard:look.beard===true,height:choice(look.height,['standard','shorter','taller'],name,'height')??(child?'shorter':'standard'),
    hat:choice(look.hat,options.hat,name,'hat'),
    shape:choice(house.shape,options.shape.filter(s=>s!=='custom'),name,'house shape')??options.shape[n%10],
    paint:colour(house.walls,name,'walls')??paints[n%paints.length],roof:colour(house.roof,name,'roof')??roofs[(n>>2)%roofs.length],
    grounds:choice(house.grounds,options.grounds,name,'grounds')??options.grounds[(n>>3)%options.grounds.length]})}
 })
}
// Photos are shrunk, and their hidden details such as location are left out.
export async function shrinkPhotos(list,shelf,sharp){
 mkdirSync(join(shelf,'photo'),{recursive:true})
 for(const f of list)if(f.photo)await sharp(f.photo).rotate().resize(512,512,{fit:'cover',position:'attention'}).webp({quality:82}).toFile(join(shelf,'photo',f.sourceKey+'.webp'))
}
