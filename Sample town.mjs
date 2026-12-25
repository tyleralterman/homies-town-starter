// A whole pretend town on this computer: the same group sign-in and neighbours as
// the live one, with made-up residents. Nothing is sent and nothing is kept.
//   npm run sample        then open the link it prints
import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createTown} from './Shared Town/server.mjs'
import {groupBook} from './Group pilot.mjs'
import {scenery} from './Group scenery.mjs'
import {privateCandidates} from './Email invitations.mjs'
// Use a drawing key only if TOWN_CLAUDE_KEY is set on purpose, never one saved on this Mac.
process.env.NODE_TEST_CONTEXT??='sample'
export async function sample({port=4207,say=console.log}={}){
 process.chdir(fileURLToPath(new URL('./Shared Town/',import.meta.url)))
 const origin='https://sample.invalid'
 const book=groupBook(origin,async(to,subject,text)=>say('\n✉️  To '+to+': '+(text.match(/\b\d{6}\b/)?.[0]||subject)))
 book.scenery=scenery(book,privateCandidates(),fileURLToPath(new URL('./no pictures/',import.meta.url)))
 const town=createTown({origin,invites:book.invites,guestMail:book})
 town.listen(0,'127.0.0.1');await once(town,'listening')
 // The town insists on https. This stands in for it, on this computer only.
 let here=''
 const front=createServer((req,res)=>{
  if('http://'+req.headers.host!==here){res.writeHead(403);return res.end()}
  const headers={...req.headers};if(headers.origin===here)headers.origin=origin
  const inner=request({port:town.address().port,host:'127.0.0.1',method:req.method,path:req.url,headers},r=>{
   const out={...r.headers};if(out['set-cookie'])out['set-cookie']=out['set-cookie'].map(c=>c.replace('; Secure',''))
   res.writeHead(r.statusCode,out);r.pipe(res)
  })
  inner.on('error',()=>{res.writeHead(502);res.end()});req.pipe(inner)
 })
 front.listen(port,'127.0.0.1');await once(front,'listening')
 here='http://127.0.0.1:'+front.address().port
 return {link:book.link.replace(origin,here),close(){front.close();town.close();front.closeAllConnections();town.closeAllConnections()}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {link}=await sample({port:Number(process.env.PORT||4207)})
 console.log('Sample town, made-up people only.\n\n  '+link+'\n\nUse any made-up email, such as wren@example.invalid. The sign-in code appears here.')
}
