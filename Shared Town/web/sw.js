// One small job: if the town is restarting when someone opens it, show a page
// that says so and tries again by itself. It keeps that one page and nothing
// else: no app files, no pictures, nobody's details. Only opening the town's
// page passes through here. Sign-in, saving and pictures never do.
//
// To switch it off for everyone, change on to false and deploy. Each browser
// picks that up the next time it opens the town, then removes this and its page.
const on=true
const page='/updating.html',box='town-updating-1'
const clear=keep=>caches.keys().then(all=>Promise.all(all.filter(k=>k!==keep).map(k=>caches.delete(k))))
self.addEventListener('install',e=>{
 self.skipWaiting()
 if(on)e.waitUntil(caches.open(box).then(c=>c.add(new Request(page,{cache:'reload'}))))
})
self.addEventListener('activate',e=>e.waitUntil(on?clear(box).then(()=>self.clients.claim()):clear().then(()=>self.registration.unregister())))
if(on)self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||r.mode!=='navigate'||r.destination!=='document')return
 const waiting=()=>caches.match(page).then(saved=>saved||Response.error())
 e.respondWith(fetch(r).then(answer=>answer.status>=502?waiting():answer).catch(waiting))
})
