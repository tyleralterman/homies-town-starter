// A local simulation can contribute to the viewer’s own journal only.
// Mutual requests are a separate, explicit server-side operation.
let sampledAt=-1
const sceneStarts=new Map()
function observeMeetups(time){
 if(!window.recordMoment||time-sampledAt<.6&&time>=sampledAt)return
 sampledAt=time
 const c=guestKey.get(localKey),a=c?.state
 if(!a||document.hidden||paused)return
 const current=new Set()
 function visit(other,kind){
  if(!other?.privateKey||other===c)return
  const key=kind+'/'+other.privateKey
  current.add(key)
  if(!sceneStarts.has(key))sceneStarts.set(key,time)
  if(time-sceneStarts.get(key)<2.4)return
  sceneStarts.set(key,Infinity)
  window.recordMoment(other.privateKey,kind)
 }
 if(sceneVisit?.mode==='meet'&&sceneVisit.a===c)visit(sceneVisit.b,'meet')
 else if(!sceneVisit){
  const kind=({chat:'chat',listening:'chat',dance:'dance',picnic:'picnic',sit:'tea',breath:'breath',yoga:'yoga',sing:'music',keys:'music',drums:'music',teach:'study',carry:'walk',hug:'hug'})[a.action]
  if(kind)for(const row of socialLines(c,actors))for(const q of row.list)if(q.state?.partnerId===c.id||a.programme&&a.programme===q.state?.programme)visit(q,kind)
 }
 for(const key of sceneStarts.keys())if(!current.has(key))sceneStarts.delete(key)
}
