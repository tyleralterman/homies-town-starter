import {createServer} from 'node:http'
import {connectTwilio} from './twilio.mjs'

function screen(status,error,town){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Homies Town · SMS setup</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#102b31;color:#123d39;font:16px/1.46 system-ui}
main{max-width:496px;margin:5vh auto;padding:30px;background:#fffdf6;border-radius:26px}
header{font:italic bold 22px Georgia}header span{color:#d56b21}h1{font: bold 34px Georgia;margin:18px 0 10px}a{color:#07665c}
small{display:block;color:#435e59;font-size:14px;margin:12px 0}label,summary{display:block;margin:14px 0;font-weight:600}summary{display:list-item;cursor:pointer}
input,button,.go{display:block;margin-top:6px;width:100%;font:inherit;font-weight:400;padding:12px;border:1px solid #aec9bf;border-radius:14px}
button,.go{background:#10665b;color:white;cursor:pointer;border:0;border-radius:30px;text-align:center;text-decoration:none;font-weight:bold}
[role=alert]{color:#983213;font-weight:600}p{margin:10px 0}details{margin-top:18px}footer{margin-top:18px;border-top:1px solid #dedac8}
</style><main><header><span>✴</span> Homies Town</header>
${error?'<p role="alert">'+error.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</p>':''}
${status?'<h1>Twilio connected</h1><p>Sign-in codes will arrive by SMS. '+(status.sms?'At sign-in, opt in to receive both sides of test introductions. Delivery requires an approved sender.':'Introduction alerts stay in your inbox. '+(status.trial?'Trial accounts can only send preset messages.':'Add a Messaging Service with an approved sender for custom texts.'))+'</p><a class="go" href="'+town+'">Try my number</a><details><summary>Change connection</summary>':'<h1>Set up real texts</h1>'}
<p>Open the <a href="https://1console.twilio.com/" target="_blank" rel="noopener noreferrer">Twilio Console</a> and verify your own phone. Copy the two live credentials from Account Info.</p>
<small>On a free trial, open Identity → Verify → Try out Verify first. You can test sign-in codes without buying a number.</small>
<form method="post" autocomplete="off">
<label>Account SID<input name="sid" placeholder="AC…" required maxlength="40" spellcheck="false" autocapitalize="off"></label>
<label>Auth Token<input name="token" type="password" autocomplete="off" required maxlength="40"></label>
<details ${error?'open':''}><summary>Service settings (optional)</summary>
<small>We’ll look for a Verify service automatically. If you have several, choose one with six-digit codes.</small>
<label>Verify Service SID<input name="verifySid" placeholder="VA…" maxlength="40"></label>
<small>Only add a Messaging Service on a paid account with an approved sender. Carrier charges may apply when you test.</small>
<label>Messaging Service SID<input name="serviceSid" placeholder="MG…" maxlength="40"></label></details>
<button>Check and connect</button></form>${status?'</details>':''}
<footer><small>This Mac keeps credentials in memory until the test stops. Connecting only checks settings. It sends no texts and makes no purchases.</small></footer></main></html>`
}
export function setupServer(practice,{town,request}){
 let status
 return createServer(async(req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  function fail(){res.writeHead(403);res.end('Open SMS setup directly on this Mac.')}
  if(req.headers.host!==host||req.headers['tailscale-user-login']||req.headers['x-forwarded-for']||req.url!=='/')return fail()
  if(req.method==='GET')return res.end(screen(status,'',town))
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']?.split(';')[0]!=='application/x-www-form-urlencoded')return fail()
  try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>1024)return fail()}
   const fields=Object.fromEntries([...new URLSearchParams(body)].map(([k,v])=>[k,v.trim()]))
   const adapter=await connectTwilio(fields,request)
   practice.connect(adapter)
   status={trial:adapter.trial,sms:!!adapter.send}
   res.writeHead(303,{Location:'/'});res.end()
  }catch(e){
   res.writeHead(400);res.end(screen(status,e.status?e.message:'Couldn’t connect to Twilio. Please retry.',town))
  }
 })
}
