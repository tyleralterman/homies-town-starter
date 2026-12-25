// What someone who hasn't signed in may see after pressing Look around. The owner
// decided on 23 December 2026: names, photos, avatars, houses and what people
// are doing around town. Nothing else. The list below is built field by field,
// so a new profile field never appears here by accident. What people do on the
// map is made up by the map from their id, never from their interests.
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {publicPlaces} from './places/index.mjs'
import {homeOf} from './town.mjs'
import {isIPv6} from 'node:net'
import {publicLook} from './original/looks.mjs'
// One home or phone network counts as one visitor, however its address is written.
export function network(value=''){
 const ip=String(value).trim().toLowerCase().slice(0,45)
 if(!isIPv6(ip))return ip
 const v4=ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);if(v4)return v4[1]
 const [a,b]=ip.split('::'),left=a?a.split(':'):[],right=b?b.split(':'):[],size=[...left,...right].reduce((n,x)=>n+(x.includes('.')?2:1),0)
 return (b===undefined?left:[...left,...Array(8-size).fill('0'),...right]).slice(0,4).map(x=>parseInt(x,16).toString(16)).join(':')
}
// Someone's original avatar and house pass through their own cleaner.
const short=p=>({id:p.id,name:p.name,style:p.style,plot:p.plot,photo:p.photo||'',...(p.figure?{figure:p.figure}:{}),...(p.homePic?{homePic:p.homePic}:{}),tags:[],...(p.original&&publicLook(p.original)?{original:publicLook(p.original)}:{}),local:true})
export function lookAround(){
 // A fresh secret each start, so these ids and passes lead nowhere else.
 const secret=randomBytes(32),sign=v=>createHmac('sha256',secret).update(v).digest('hex'),stay=7200
 const idOf=m=>'local-'+sign('id '+m.id).slice(0,16),shown=m=>!m.disabled&&!m.out&&m.profile.name&&m.lookAround===true
 // Kept in memory only. Slows down copying without storing who visited.
 const counts=new Map()
 function allow(kind,who,n,period,now=Date.now()){
  if(counts.size>20000)for(const [k,c] of counts)if(c.until<=now)counts.delete(k)
  const k=kind+' '+sign('ip '+who).slice(0,16),c=counts.get(k)
  if(!c||c.until<=now){counts.set(k,{n:1,until:now+period});return true}
  return ++c.n<=n
 }
 // Logs whether Cloudflare's address header arrives, never the address.
 const noted=new Set(),note=who=>{const k=who?'present':'missing';if(!noted.has(k)){noted.add(k);console.log('Visitor address header: '+k)}}
 const passOf=cookies=>cookies.match(/(?:^|; *)look=\d{13}\.([a-f0-9]{64})(?:;|$)/)?.[1]||''
 return {
  view(state,scenery){
   const residents=scenery?.visitors?.(state)||[]
   const members=state.members.filter(shown).map(m=>({id:idOf(m),name:m.profile.name,style:m.profile.style,plot:homeOf(m),photo:m.photo?'/look/'+idOf(m).slice(6)+'.jpg':''}))
   return {people:[...residents,...members].map(short).sort((a,b)=>a.plot-b.plot),places:publicPlaces}
  },
  photo(state,key){const m=state.members.find(m=>shown(m)&&m.photo&&'/look/'+idOf(m).slice(6)+'.jpg'===key);return m?Buffer.from(m.photo.split(',')[1],'base64'):null},
  pass(now=Date.now()){const until=String(now+stay*1000);return {value:until+'.'+sign('pass '+until),stay}},
  holds(cookies='',now=Date.now()){
   const [,until,mark]=cookies.match(/(?:^|; *)look=(\d{13})\.([a-f0-9]{64})(?:;|$)/)||[]
   return !!until&&Number(until)>now&&timingSafeEqual(Buffer.from(mark),Buffer.from(sign('pass '+until)))
  },
  // Friends at one party share an address, so its limit is generous. Without an
  // address everyone shares one strict limit. Seeing everyone takes
  // about 500 pictures, so one pass opens 700.
  list(who){note(who);return allow('list',who,who?40:12,600000)&&allow('all','',900,3600000)},
  picture:(who,cookies='')=>allow('pass',passOf(cookies),700,7200000)&&allow('picture',who,who?6000:1500,3600000)&&allow('pictures','',40000,3600000)
 }
}
export const robots=`User-agent: *
Disallow: /api
Disallow: /pic/
Disallow: /look/
Disallow: /photo/

User-agent: GPTBot
User-agent: ClaudeBot
User-agent: CCBot
User-agent: Google-Extended
User-agent: PerplexityBot
User-agent: Bytespider
User-agent: meta-externalagent
User-agent: Applebot-Extended
User-agent: Amazonbot
Disallow: /
`
