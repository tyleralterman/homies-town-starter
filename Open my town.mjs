// Opens your own town.
//   npm start              on this computer, to try it. Sign-in codes print here and nothing is kept.
//   npm run live           for friends. Needs an address and an email account that sends the codes.
// What makes it yours is in the My town folder. See Make your own town.md.
import {createServer,request} from 'node:http'
import {connect as dial,createServer as relay} from 'node:net'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {home,town as settings,friends as readFriends,firstRun,shrinkPhotos} from './My town.mjs'
import {openArchive} from './Town archive.mjs'
import {scenery} from './Group scenery.mjs'
import {controlPanel,groupBook} from './Group pilot.mjs'
import {claimDesk} from './Claim desk.mjs'
import {leave} from './Leave town.mjs'
import {createTown} from './Shared Town/server.mjs'
import {keeper,fileStore,memoryStore} from './Shared Town/behaviors.mjs'
import {townAsk} from './Shared Town/designer.mjs'
import {eventDesk} from './Shared Town/events.mjs'
import {watchSky} from './Shared Town/sky.mjs'
const code=fileURLToPath(new URL('./Shared Town/',import.meta.url)),need=createRequire(join(code,'package.json')),local='127.0.0.1'
// The code says "Homies Town". This puts your town's name, address and host in instead.
export const rename=t=>s=>s.replaceAll('Homies Town',t.name).replaceAll('https://your-town.example',t.address||'').replaceAll('ask your host',t.host==='Your host'?'ask your host':'ask '+t.host).replaceAll('Ask your host',t.host==='Your host'?'Ask your host':'Ask '+t.host).replaceAll('How your host knows',t.host==='Your host'?'How your host knows':'How '+t.host+' knows').replaceAll('Your host’s take',t.host+'’s take')
// A copy of the pages with your words in them, so the code itself never changes.
export function stage(t,to=mkdtempSync(join(tmpdir(),'town-'))){
 const put=rename(t)
 for(const e of readdirSync(code,{withFileTypes:true})){
  if(['node_modules','data','tests','tools'].includes(e.name)||e.name.startsWith('.'))continue
  if(['web','dist'].includes(e.name))cpSync(join(code,e.name),join(to,e.name),{recursive:true})
  else symlinkSync(join(code,e.name),join(to,e.name),e.isDirectory()?'junction':'file')
 }
 for(const d of ['web','dist'])for(const f of readdirSync(join(to,d)))if(/\.(html|js|json|css)$/.test(f)){
  const path=join(to,d,f),was=readFileSync(path,'utf8'),now=put(was)+(f==='theme.css'&&!t.lookAround?'\n[data-act="look"],[data-act="visitors"],#visitorAsk{display:none!important}\n':'')
  if(now!==was)writeFileSync(path,now)
 }
 return to
}
// Email through Gmail, or through any other service that gives you an SMTP address.
export function mailer(t,env){
 const {createTransport}=need('nodemailer'),limits={connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,disableFileAccess:true,disableUrlAccess:true}
 const user=env.GMAIL_USER?.trim(),pass=env.GMAIL_APP_PASSWORD?.replace(/\s/g,''),from=env.MAIL_FROM?.trim()||user
 if(!env.SMTP_URL&&!(user&&pass))return null
 if(!env.SMTP_URL&&!/^[a-zA-Z0-9]{16}$/.test(pass))throw Error('GMAIL_APP_PASSWORD should be the 16-letter app password from Google, not your normal password.')
 if(!from)throw Error('Set MAIL_FROM to the address your emails come from.')
 const smtp=env.SMTP_URL?createTransport(env.SMTP_URL,limits):createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass},...limits})
 smtp.verify().then(()=>console.log('Email is connected.'),e=>console.error('Email is not answering yet: '+(e.code||'unknown')))
 const put=rename(t)
 return async(to,subject,text)=>{await smtp.sendMail({from:{name:t.name,address:from},to,subject:put(subject),text:put(text)})}
}
function prepare(book,cast,shelf,t){
 book.scenery=scenery(book,cast,shelf)
 // Until you say otherwise, someone who hasn't signed in sees no friends at all.
 if(!t.lookAround)book.scenery.visitors=()=>[]
 // A friend with an email in your list is matched to it, so nobody else can take their character.
 for(const f of cast)if(f.email&&!t.removed.includes(f.email)&&f.claim!==false&&!book.idOf(f.email))try{book.bind(f.email,f)}catch(e){console.warn(f.name+' was not matched to their email: '+e.message)}
 return book
}
const link=book=>book.link
export async function preview({port=4207,dir=home,say=console.log}={}){
 firstRun(dir)
 const t={...settings(dir,{}),address:'http://'+local+':'+port},cast=readFriends(dir),shelf=mkdtempSync(join(tmpdir(),'town-pictures-'))
 await shrinkPhotos(cast,shelf,need('sharp'))
 const pages=stage(t);process.chdir(pages)
 // The town insists on https. A stand-in in front of it allows this computer to visit.
 const origin='https://preview.invalid'
 const book=prepare(groupBook(origin,async(to,subject,text)=>say('\n✉️  To '+to+': '+(text.match(/\b\d{6}\b/)?.[0]||subject))),cast,shelf,t)
 const inside=createTown({origin,invites:book.invites,guestMail:book,lookOpen:t.lookAround,behaviors:keeper({store:memoryStore()})})
 inside.listen(0,local);await once(inside,'listening')
 let here=''
 const front=createServer((req,res)=>{
  if('http://'+req.headers.host!==here){res.writeHead(403);return res.end()}
  const headers={...req.headers};if(headers.origin===here)headers.origin=origin
  const inner=request({port:inside.address().port,host:local,method:req.method,path:req.url,headers},r=>{
   const out={...r.headers};if(out['set-cookie'])out['set-cookie']=out['set-cookie'].map(c=>c.replace('; Secure',''))
   res.writeHead(r.statusCode,out);r.pipe(res)
  })
  inner.on('error',()=>{res.writeHead(502);res.end()});req.pipe(inner)
 })
 front.listen(port,local);await once(front,'listening')
 here='http://'+local+':'+front.address().port
 return {name:t.name,friends:cast.length,link:link(book).replace(origin,here),close(){front.close();inside.close();front.closeAllConnections();inside.closeAllConnections();process.chdir(tmpdir());for(const d of [pages,shelf])rmSync(d,{recursive:true,force:true})}}
}
// The link friends join with. Made once and kept with your town.
function ticket(dir){
 const path=join(dir,'join-link.key')
 if(!existsSync(path))writeFileSync(path,randomBytes(24).toString('base64url'),{mode:0o600})
 return readFileSync(path,'utf8').trim()
}
export async function live({env=process.env,dir=home,data=env.TOWN_DATA||join(home,'data'),port=Number(env.PORT||8080),panelPort=4290,listen=env.TOWN_LISTEN||'0.0.0.0',send,say=console.log}={}){
 const t=settings(dir,env),cast=readFriends(dir)
 if(!t.address)throw Error('Put your town’s address in My town/town.json first, like https://my-town.fly.dev')
 send??=mailer(t,env)
 if(!send)throw Error('Set GMAIL_USER and GMAIL_APP_PASSWORD, or SMTP_URL and MAIL_FROM, so the town can email sign-in codes.')
 mkdirSync(data,{recursive:true,mode:0o700})
 const {left,missing}=leave(data,t.removed);if(left)say('Taken out of town for good: '+left+(left===1?' person.':' people.'))
 for(const e of missing)say('Nobody in town signs in with '+e+', so there was nobody to take out. If they were taken out before, that’s right. If not, check the spelling under "removed" in My town/town.json.')
 const shelf=join(data,'pictures');rmSync(shelf,{recursive:true,force:true});await shrinkPhotos(cast,shelf,need('sharp'))
 process.chdir(stage(t))
 // Which header holds a visitor's network address. Only one your host always sets itself can be trusted.
 const trusted=(env.VISITOR_ADDRESS_HEADER||(env.FLY_APP_NAME?'fly-client-ip':'')).toLowerCase()
 let inside,book
 const panel=controlPanel(async()=>{
  const archive=openArchive(data)
  try{
   book=prepare(groupBook(t.address,send,Date.now,archive,ticket(data)),cast,shelf,t)
   inside=createTown({origin:t.address,invites:book.invites,guestMail:book,lookOpen:t.lookAround,behaviors:keeper({store:fileStore(join(data,'behaviors.json')),ask:townAsk()}),liveEvents:eventDesk({store:fileStore(join(data,'events.json'))}),...(t.weather?{sky:watchSky()}:{})})
   book.desk=claimDesk(book)
   return book
  }catch(e){archive.close();console.error('The town did not open: '+e.message);throw e}
 },()=>cast.filter(f=>f.claim!==false),async()=>send,undefined,{recall:()=>({user:'',password:''}),remember:()=>false,forget(){}})
 if(!await panel.resume(ms=>new Promise(r=>setTimeout(r,Math.min(ms,2000))),2))throw Error('The town could not be opened.')
 const front=createServer((req,res)=>{
  const visitor=trusted&&req.headers[trusted];delete req.headers['cf-connecting-ip'];if(visitor)req.headers['cf-connecting-ip']=String(visitor)
  // Sign-in codes and sessions never travel over an unencrypted visit.
  if(req.headers['x-forwarded-proto']==='http'){res.writeHead(308,{location:t.address+(/^\/(?!\/)/.test(req.url)?req.url:'/')});return res.end()}
  inside.emit('request',req,res)
 })
 front.listen(port,listen);await once(front,'listening')
 panel.listen(panelPort,local);await once(panel,'listening')
 // Your host page. On Fly it is reachable only through your own signed-in connection.
 let door
 if(env.FLY_PRIVATE_IP){door=relay(a=>{const b=dial(panelPort,local);a.pipe(b).pipe(a);for(const s of [a,b])s.on('error',()=>{a.destroy();b.destroy()})}).listen(panelPort,env.FLY_PRIVATE_IP)}
 say(t.name+' is open at '+t.address+' with '+cast.length+' friends.')
 return {book,link:link(book),front,panel,close(){door?.close();front.close();panel.close();inside.emit('close');front.closeAllConnections();panel.closeAllConnections()}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(process.argv.includes('--live')){
   // If your friends list or settings have a problem, this says so in plain words and stops.
   const open=await live();for(const s of ['SIGINT','SIGTERM'])process.once(s,()=>{open.close();setTimeout(()=>process.exit(0),200)})
  }else{
   // Use a drawing key only if TOWN_CLAUDE_KEY is set on purpose, never one saved on this Mac.
   process.env.NODE_TEST_CONTEXT??='preview'
   const made=firstRun(),{link,name,friends}=await preview({port:Number(process.env.PORT||4207)})
   if(made.length)console.log('Made My town/'+made.join('.json and My town/')+'.json. Edit them, then run this again.')
   console.log('\n'+name+' is open on this computer, with '+friends+' friends.\n\n  '+link+'\n\nSign in with any made-up email, such as wren@example.invalid. The code appears here.\nNothing is kept. Press Control and C to stop.')
  }
 }catch(e){console.error('\n'+(e.message||e)+'\n');process.exit(1)}
}
