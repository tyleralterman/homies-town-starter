// What may travel about how someone behaves in town. Only finished members get
// it. Fixed words and numbers pass; free text passes only where the engine
// already knows the word, or the person's approved profile already shows it.
const list=(v,ok)=>Array.isArray(v)?[...new Set(v.filter(ok))].slice(0,40):[]
const among=words=>{const s=new Set(words);return v=>s.has(v)}
const themes='books music movement places wonder play building colour food wild ideas'.split(' ')
const practices='rowing fishing boating space choir voice conductor keys decks lab sketch move still camera table arcade host cook teach grow puppet clown'.split(' ')
const collabs='play theory song dance mural book garden film'.split(' '),qualities=['social','builder','reflective','playful']
const venues='stage circus music film studio technology school hosting garden dream'.split(' '),roles='walk gather dance coffee reading teacher hollyhock spirituality music lab'.split(' ')
export const parts='restaurant rocket arcade supper sketch planner tea1 tea2 tea3 litter yogi treasure scraps headphones'.split(' ')
const label=v=>typeof v==='string'&&/^[\p{L}\p{N} :&'’!.+-]{1,40}$/u.test(v),small=v=>Number.isInteger(v)&&v>=0&&v<200
const token=v=>typeof v==='string'&&/^[a-z]{2,16}$/.test(v)
export function publicNature(stage){
 const n=stage?.nature,m=n?.muse
 if(!n||!m)return
 const weights=Object.fromEntries(Object.entries(m.weights||{}).filter(([k,v])=>themes.includes(k)&&Number.isFinite(v)).map(([k,v])=>[k,Math.round(v*100)/100]))
 const flags=Object.fromEntries(['playful','gamer','performer'].filter(k=>n[k]===true).map(k=>[k,true]))
 const museFlags=Object.fromEntries(['filmmaker','fictionClub','pokerPractice','nurseryGuide'].filter(k=>m[k]===true).map(k=>[k,true]))
 return {...flags,practice:list(n.practice,among(practices)),collabs:list(n.collabs,among(collabs)),affinity:list(n.affinity,among(venues)),
  ...(roles.includes(n.role)?{role:n.role}:{}),...(parts.includes(n.part)?{part:n.part}:{}),
  zones:list(stage.zones,small),signature:list(stage.design?.roles??stage.nature?.signature,v=>typeof v==='string'&&/^[a-zA-Z]{2,16}$/.test(v)),topics:list(n.topics,label),agenda:list(n.agenda,label),keen:(Array.isArray(n.keen)?n.keen:[]).filter(k=>Array.isArray(k)&&label(k[0])&&Number.isFinite(k[1])).slice(0,40).map(([t,w,teach])=>[t,Math.round(w*100)/100,...(teach?[1]:[])]),
  muse:{...museFlags,weights,themes:list(m.themes,among(themes)),confirmedThemes:list(m.confirmedThemes,among(themes)),qualities:list(m.qualities,among(qualities)),
   dances:list(m.dances,label),subjects:list(m.subjects,token),shelves:list(m.shelves,token),groups:list(m.groups,small),hubs:list(m.hubs,small),
   common:list(m.common,label),fine:list(m.fine,label),skills:list(m.skills,label)}}
}
