// The one place where web residents become residents of the original town.
// Everything here comes from what members chose to share.
const leftOut=new Map()
const skipped=(what,who)=>{if(!leftOut.has(what))leftOut.set(what,new Set());leftOut.get(what).add(who)}
window.leftOut=()=>Object.fromEntries([...leftOut].map(([k,v])=>[k,v.size]))
const interestThemes={books:/book|read|writ|poe|fiction|story|literat/i,music:/music|sing|song|choir|drum|guitar|piano|dj/i,ideas:/philosoph|psycholog|science|tech|ai\b|research|startup|learn|history/i,food:/food|cook|bak|tea|coffee|wine/i,movement:/danc|yoga|run|climb|butoh|sport|movement|martial/i,building:/build|engineer|design|craft|robot|maker|architect/i,wild:/garden|nature|hik|plant|animal|outdoor|forest/i,wonder:/medit|spirit|magic|astro|breath|ritual|mystic/i,places:/travel|cit(y|ies)|explor/i,play:/game|play|improv|comedy|clown/i}
const themesFor=tags=>Object.entries(interestThemes).filter(([,r])=>tags.some(t=>r.test(t))).map(([k])=>k)
// The web town and the original share one survey of 218 plots, so everyone keeps
// the plot they have. In the private original, someone's side of town, commute,
// shared door and Moonrise House carry private meaning. None of those are read here
// even if they are ever sent.
const hillside=new Set(landscape.plots.filter(p=>p.zone===9).map(p=>p.id))
const roofThemes=['books','music','ideas','food','movement','building','wild','wonder']
// Homes and landmarks that members designed, on their own lots.
const spotLots=new Map(),spotStyles=new Map(),drawnSpots=new Set()
// While the page shows a panel under the map (a visit, a home, who's here), the
// Explore list steps aside, so on a phone the panel sits right under the map.
try{
 const under=parent!==window&&parent.document.getElementById('scene')
 if(under){
  const step=()=>document.getElementById('quickTrip')?.classList.toggle('away',under.childElementCount>0)
  new MutationObserver(step).observe(under,{childList:true});addEventListener('load',step)
 }
}catch{}
// Clubhouses stand on ten plots kept for them (clubPlots in places/index.mjs, which
// keeps builders off these). An interest always asks for the same plots in the same order, and
// interests are served in a fixed order of their own, so a clubhouse stays put
// when people join. Nothing is planned for someone just looking around, since a
// clubhouse shows who shares an interest. Some subjects never get one.
const clubPool=[64,65,66,67,69,70,71,72,73,74]
const noClub=new RegExp(['health','medic','therap','illness','disease','cancer','diagnos','disab','adhd','autis','depress','anxi','trauma','recover','sober','addict','\\bdiet','weight','surger','hospital','chronic','\\bmental','longevity','bodywork','hakomi','healing','reiki','psycholog','psychiatr','counsel','somatic','grief','injur','\\bpain\\b','sick','\\bhiv\\b','positive','negative','status','neurodiver',
 'religio','christ','catholic','church','buddh','jewish','judai','islam','muslim','hindu','\\bpray','\\bgod','faith','spirit','vajrayana','dzogchen','tantra','kirtan','mystic','witch','bible','torah','quran','worship','\\bzen\\b','jhana','orthodox','temple','mosque','synagogue','sacred','shaman','astrolog','tarot','oracl','atheis','secular','pagan',
 'politic','activis','democrat','republican','socialis','communis','libertarian','conservativ','liberal','anarch','marxis','feminis','\\belection','\\bvot',
 '\\bsex','\\bkink','polyam','queer','\\bgay\\b','lesbian','bisexual','\\btrans\\b','transgender','nonbinary','non-binary','lgbt','gender',
 'dating','romanc','girlfriend','boyfriend','\\bpartner','\\bwife','husband','marri','\\bsingle\\b','crush','matchmak','divorc','flirt','relationship',
 'drug','psychedel','ketamine','mdma','\\blsd\\b','cannabis','\\bweed\\b','alcohol','drunk','\\bwine','\\bbeer','cocktail','whisk','smok'].join('|'),'i')
// A clubhouse may only stand for something a person lists as an interest (tags), their
// work, a skill, a community or a project. Words about someone's personality or
// spirit never name one, even where another person lists the same word as an interest.
let clubBarred=new Set()
const clubFields=['interests','work','skills','communities','projects'],listOf=(p,k)=>Array.isArray(p?.[k])?p[k].filter(w=>typeof w==='string'):[]
const clubBar=profiles=>{clubBarred=new Set(profiles.flatMap(p=>[...listOf(p,'qualities'),...listOf(p,'spirit')]).map(w=>w.trim().toLowerCase()))}
// Teacher, Educator and Teaching are one club, not three.
const clubSame=w=>/^(teach(er|ers|ing)|educat(or|ors|ion))$/i.test(w)?'Teaching':w
const clubTopics=p=>[...new Set([...listOf(p,'tags'),...clubFields.flatMap(k=>listOf(p,k))].map(w=>clubSame(w.trim())).filter(w=>w&&!clubBarred.has(w.toLowerCase())&&!noClub.test(w)))]
window.clubTopics=clubTopics
const clubHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function clubOrder(list){
 clubLooks=new Map()
 if(justLooking)return []
 // A subject that already has a district or a place of its own needs no clubhouse.
 const has=new Set([...Object.values(typeof placeNames==='object'?placeNames:{}),...(typeof atlas==='object'&&atlas.plan||[]).map(p=>p.name)].filter(Boolean).map(s=>String(s).toLowerCase()))
 // Bigger circles come first, in three broad bands so that one person joining
 // rarely changes the order; within a band the order never changes.
 const band=n=>n>=15?0:n>=7?1:2
 const fit=list.filter(([topic])=>!noClub.test(topic)&&!has.has(topic.toLowerCase()))
 window.clubSizes=fit.map(([,set])=>set.size).sort((a,b)=>b-a)
 const order=fit.sort(([a,x],[b,y])=>band(x.size)-band(y.size)||clubHash('club '+a.toLowerCase())-clubHash('club '+b.toLowerCase())||a.localeCompare(b))
 clubEmblem(order.slice(0,clubPool.length).map(([topic])=>topic.toLowerCase()))
 return order
}
const clubPaints=[['#1c696a','#42cfc2','#d98a52'],['#803456','#fd8e95','#e9c98a'],['#af3a32','#ffebba','#3f7f86'],['#235572','#efa94e','#c9605a'],['#5a3f8a','#c9b6ff','#e7b566'],['#2f6b3c','#bfe08a','#c56a4a'],['#b06a1f','#ffe2a0','#356f8f'],['#7a2f2f','#f3b0a0','#4f8f7a'],['#1f4f4f','#9be0d0','#b85f8a'],['#4a4f8f','#ffd37b','#5f9a6a']]
const clubEmblems=[[/filmmak|cinematogr|videograph/,'camera'],[/film|cinema|movie/,'slate'],[/guitar/,'guitar'],[/\bart\b|artist|paint|draw|illustrat/,'palette'],[/produc|direct/,'slate'],[/poet|writ|fiction|literat|author/,'quill'],[/travel|aviation/,'plane'],[/card game|poker/,'cards'],[/contact/,'pair'],[/danc|butoh|movement/,'twirl'],[/magic|cabaret|circus|clown/,'hat'],[/game|puzzle/,'dice'],[/universit|research|philosoph|science/,'mind'],[/teach|educat|school|facilitat|product|planning/,'board'],[/software|tech|programm|coding|engineer/,'computer'],[/communit|hosting|neighbo/,'houses'],[/coach|scene|explor/,'compass'],[/music|choir|sing/,'note'],[/theat|playwright|improv|perform/,'stage'],[/yoga|somatic/,'lotus']]
const clubSpare=['compass','houses','mind','stage','note','board','quill','lotus','dice','cards','hat','slate','camera','guitar','computer','plane']
let clubLooks=new Map(),clubMarks=new Map()
// Looks are handed out for the whole town at once, so two clubhouses never share
// an emblem or colours, and the ones with an obvious emblem get it first.
const clubLook=topic=>clubLooks.get(String(topic).toLowerCase())||{}
function clubEmblem(topics){
 clubMarks=new Map();const used=new Set(),want=t=>clubEmblems.find(([rx])=>rx.test(t))?.[1]
 for(const t of topics){const e=want(t);if(e&&!used.has(e)){used.add(e);clubMarks.set(t,e)}}
 for(const t of topics)if(!clubMarks.has(t)){const e=clubSpare.find(e=>!used.has(e))||'compass';used.add(e);clubMarks.set(t,e)}
}
function clubDress(t,id){
 const [roof,edge,wall]=clubPaints[clubPool.indexOf(id)%clubPaints.length]
 clubLooks.set(t,{emblem:clubMarks.get(t),roof,edge,wall})
}
// "Dancer" on a building reads as a person, and "Theater" as the town's own stage.
function clubName(topic){
 const t=String(topic).trim()
 if(/\b(club|circle|society|guild|collective|group|troupe|choir|band|university|school|lab|house)\b/i.test(t))return t
 const m=t.match(/^(.*?)(\p{L}+(?:er|or|ist|ian))$/iu)
 return m&&!/^(theater|computer|guitar|water|paper|poker|soccer|summer|winter|laughter|history)$/i.test(m[2])?t+'s’ circle':t+' club'
}
function clubPlot(topic,free){
 const t=topic.toLowerCase(),id=clubPool.filter(id=>free.has(id)).sort((a,b)=>clubHash(t+' on '+a)-clubHash(t+' on '+b))[0]
 if(id!=null)clubDress(t,id)
 return id==null?null:free.get(id)
}
window.clubRules={order:clubOrder,plot:clubPlot,pool:clubPool,name:clubName,look:clubLook}
// For checks: the clubhouses standing now, and the plots the survey has.
window.clubSites=()=>neighbourhood.filter(s=>String(s.key).startsWith('club.')).map(s=>({name:s.name,plot:s.plot?.id,level:s.level,members:s.links.length}))
window.surveyPlots=()=>landscape.plots.map(p=>[p.id,p.zone])
// For checks: has this place got a building standing on its plot?
window.placeDrawn=id=>drawnSpots.has(id)
let spotTicks=[]
let homeGift=null
const giftRay=new T.Raycaster()
// A letter or present waiting at the door.
function leaveMail(g,item){
 if(!item)return
/*WEB MAIL*/
}
function giftAt(x,y){
 if(!homeGift||room||!window.onHomeGift)return false
 giftRay.setFromCamera({x:x*2-1,y:1-y*2},camera)
 return giftRay.intersectObject(homeGift,true).length>0
}
function openGift(x,y){
 if(!giftAt(x,y))return false
 window.onHomeGift();return true
}
function webHome(g,lot,lead){
 const spot=spotLots.get(lot),style=lead?.features?.web
 if(!spot&&!style)return false
 if(spot){
  // A place a friend built has no drawing of its own: it is a building in the style they chose.
  const made=spotStyles.get(spot)
  if(kit.places.some(p=>p.id===spot)){const tick=kit.landmark(spot,g);if(tick)spotTicks.push({id:spot,tick})}
  else if(made){const home=kit.homeFor(made);home.scale.setScalar(1.12);g.add(home)}
  if(g.children.length)drawnSpots.add(spot)
 }
 else{const home=kit.homeFor(style);home.scale.setScalar(1.12);g.add(home);leaveMail(home,shownPeople.get(lead.key))}
 g.userData.web=true
 // Houses share materials in the web drawing code. The town fades one house at
 // a time when it stands in front of another, so each needs its own.
 const own=new Map()
 g.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(!own.has(m)){const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;own.set(m,c)
   // Snow lies on every roof, whatever it is made of.
   if(m.isMeshStandardMaterial&&!m.transparent&&!m.emissive.getHex()&&!Object.hasOwn(m,'customProgramCacheKey'))webSkin.settling(c)}
  o.material=own.get(m)
 })
 return true
}
// Someone who says what visitors can ask them about, or lists what they offer,
// gets the original's counter by their front path, dressed for the subject.
const stallKinds=[['perfume',/perfum|scent|fragranc/i],['food',/cook|bak|food|recipe|coffee|\btea\b|dinner|meal|chef|ferment|bread/i],['books',/book|writ|edit|poe|read|story|publish|zine/i],['studio',/music|record|song|sound|film|video|\bdj\b|produc|podcast/i],['art',/\bart|paint|draw|illustrat|ceramic|potter|craft|design|photo|tattoo|print/i]]
function stallFor(p){
 if(justLooking||!p||p.spot)return null
 if(['perfume','food','books','studio','art','help'].includes(p.stall))return p.stall
 // Only someone who says they offer a service gets a counter. Skills alone (most
 // friends have some) put one in front of two homes in three, which hid doors.
 const service=typeof p.service==='string'?p.service.trim():''
 if(!service)return null
 const said=[service,...(Array.isArray(p.offers)?p.offers.filter(w=>typeof w==='string'):[])].join(' ')
 return stallKinds.find(([,rx])=>rx.test(said))?.[0]||'help'
}
function toOriginal(p,i,taken){
 const tags=p.tags||[],s=p.style||{},was=p.local&&p.original
 const plot=p.plot
 if(!Number.isInteger(plot)||!landscape.plots[plot]||taken.has(plot))throw Error('This home needs its own plot')
 taken.add(plot)
 const own=natureOf(p,plot),themes=own.themes
 // A child is in town but never in the Tea's stories, of any kind, nor picked by Peek (the map button once called Discover).
 const child=!!(p.fixed||was&&was.features?.little)
 return {key:p.id,name:p.name,lot:1000+plot,plot,mail:[!!p.letter,!!p.gift],look:was?was.look:Number.isInteger(s.look)?s.look:i%30,house:p.house||p.name+'’s house',
  zones:own.zones,commute:Number(hillside.has(plot)),moon:false,sharedDoor:null,sharedLead:false,campusDoor:false,customRoof:false,
  // Until someone moves in, they look the way they do in the original. After that
  // the avatar and house they made for themselves always win.
  features:was?{...was.features}:{web:s,style:s.style,skin:s.skin,locks:s.locks},
  design:{theme:themes[0]||roofThemes[i%8],motif:was?was.design.motif:s.emblem,color:was?was.design.color:s.roof,roles:own.signature},blueprint:was?was.blueprint:null,
  muse:{kin:child?[]:own.kin||[],confirmed:child?[]:own.confirmedThemes||[],weights:own.themeWeights,themes,dances:own.dances,qualities:own.qualities,subjects:own.subjects,groups:own.groups,common:own.common,filmmaker:own.filmmaker,fictionClub:own.fictionClub,fine:own.fine,shelves:own.shelves,confirmedThemes:own.confirmedThemes,hubs:own.hubs,skills:own.skills,pokerPractice:own.pokerPractice,nurseryGuide:own.nurseryGuide},
  gamer:own.gamer,playful:own.playful,performer:own.performer,dream:own.dream,goal:own.goal,connections:[],events:own.events,leads:own.leads,weights:own.weights,role:own.role,part:own.part,
  close:false,inHighlights:!child,stall:stallFor(p),duetOK:own.romance&&!child,regular:true,renovation:[],practice:own.practice,customs:own.customs,collabs:own.collabs,affinity:own.affinity,topics:own.topics,moonNear:false}
}
// How someone behaves. A signed-in friend sees each person act on what their
// profile says, worked out by the original's own rules: first what came over
// from the original town, then anything they have added since. Someone who is
// only looking around learns nothing that way: everybody gets a made-up nature.
let justLooking=false
const joined=(...lists)=>[...new Set(lists.flat().filter(Boolean))]
function natureOf(p,plot){
 const made=nature(plot),n=justLooking?null:p.nature,m=n?.muse||{},b=justLooking?{}:p.behaviors||{}
 const pick=(k,ok)=>Array.isArray(b[k])?b[k].filter(v=>typeof v==='string'&&ok.test(v)):[],id=/^[a-zA-Z]{2,16}$/
 const customs=(Array.isArray(b.custom)?b.custom:[]).filter(e=>e&&typeof e.caption==='string'&&/^[\p{L}\p{N} '’:&,-]{3,60}$/u.test(e.caption)&&id.test(e.place)&&Array.isArray(e.modes)&&e.modes.length&&e.modes.every(v=>id.test(v))).slice(0,8).map(e=>({caption:e.caption,alone:e.alone===true,place:e.place,modes:e.modes.slice(0,3)}))
 const words=justLooking?[]:joined(p.tags,...['interests','skills','work','offers','communities','projects','qualities','spirit'].map(k=>Array.isArray(p[k])?p[k].filter(w=>typeof w==='string'):[]))
 const little=!!(p.local&&p.original?.features.little)
 if(justLooking||!n&&!words.length&&!p.behaviors)return {...made,customs:[],signature:[],themes:[],themeWeights:{},confirmedThemes:[],dances:[],subjects:[],groups:[],common:[],fine:[],hubs:[],skills:[],weights:{},affinity:[],topics:[],dream:null,goal:'',romance:!justLooking&&!little&&!p.noRomance}
 const seen=joined(ruleMatches(themeRules,words),pick('themes',id)),themes=joined(m.themes,seen,themesFor(words))
 const agenda=joined(n?.agenda,words),performer=!!n?.performer||b.performer===true||words.some(w=>performerRule.test(w))
 const events=joined(activityMatches(agenda),performer?['concert','practice']:[],pick('events',id)),leads=joined(window.greenLeads?.(agenda),pick('leads',id)),weights={}
 for(const [label,w,teaches] of n?.keen||[]){
  for(const id of activityMatches([label]))weights[id]=Math.max(weights[id]||0,w)
  if(teaches)for(const id of window.greenLeads?.([label+' teacher'])||[])if(!leads.includes(id))leads.push(id)
 }
 const dream=typeof p.dream==='string'&&p.dream.trim()
 return {customs,signature:n?.signature||[],practice:joined(n?.practice,ruleMatches(practiceRules,words),pick('practice',id)),collabs:joined(n?.collabs,ruleMatches(collabRules,words),pick('collabs',id)),affinity:joined(n?.affinity,ruleMatches(venueRules,words)),
  qualities:joined(m.qualities,pick('qualities',id)),playful:!!n?.playful||b.playful===true||words.some(w=>playfulRule.test(w)),gamer:!!n?.gamer||b.gamer===true||words.some(w=>gamerRule.test(w)),performer,
  filmmaker:!!m.filmmaker||b.filmmaker===true,fictionClub:!!m.fictionClub||b.fictionClub===true,pokerPractice:!!m.pokerPractice,nurseryGuide:!!m.nurseryGuide,
  themes,themeWeights:{...Object.fromEntries(seen.map(k=>[k,1])),...m.weights},confirmedThemes:joined(m.confirmedThemes,seen),dances:m.dances||[],subjects:joined(m.subjects,words.map(w=>w.toLowerCase())),
  groups:m.groups||[],hubs:m.hubs||[],common:joined(m.common,words),fine:joined(m.fine,words),skills:joined(m.skills,words),shelves:joined(m.shelves,pick('shelves',id)),
  // For kindred activities: what someone is into and does. Not communities, beliefs, places or character.
  kin:joined(p.tags,...['interests','skills','work','offers','projects'].map(k=>Array.isArray(p[k])?p[k].filter(w=>typeof w==='string'):[])),
  zones:n?.zones||[],topics:clubTopics(p),events,leads,weights,role:n?.role,part:n?.part,
  dream:dream?ruleMatches(dreamRules,[dream])[0]||'building':null,goal:dream||'',romance:!little&&!p.noRomance}
}
// The original gives its liveliest scenes to people it knows are playful, musical
// or keen on games. Here nobody's nature is guessed. Everyone gets a made-up one
// from a fixed shuffle of their plot number, which says nothing about them.
const shuffleOf=(n,salt)=>{let h=Math.imul(n+1,2654435761)^salt;h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return ((h^h>>>16)>>>0)/2**32}
const hobbies='choir voice conductor keys decks lab sketch move still camera table host cook teach grow puppet clown space rowing fishing rpg handheld magicDeck pokerStudy techno eventPlan'.split(' ')
const natures=['social','builder','reflective','playful'],shelfNames='fantasy space sf poems cinema stage dance climate brain science'.split(' '),teamwork='song film play dance theory book mural garden'.split(' ')
const gatherings='yoga practice lantern poetry breath sketch jam kites tea film drums books stars still circus concert flow picnic'.split(' '),leading=['breath','yoga','practice','concert','poetry']
function nature(plot){
 let salt=0;const roll=()=>shuffleOf(plot,++salt*7919),some=(list,n)=>{const left=list.slice(),out=[];while(n-->0)out.push(left.splice(Math.floor(roll()*left.length),1)[0]);return out}
 return {practice:some(hobbies,3),qualities:some(natures,roll()<.5?2:1),playful:roll()<.4,gamer:roll()<.16,performer:roll()<.25,collabs:some(teamwork,3),shelves:some(shelfNames,2),events:some(gatherings,3),leads:roll()<.18?some(leading,1):[],filmmaker:roll()<.06,fictionClub:roll()<.08,zones:some([1,2,3,4,5,7,8],roll()<.5?2:1)}
}
// Some scenes were written for one particular person. In this town the parts go
// to someone new every day. The visitor plays the lead. One stays empty on
// purpose: the private morning call.
var castBook=new Map()
function castRole(part){return castBook.get(part)||'nobody'}
function castParts(entries,self){
 castBook=new Map()
 const day=Math.floor(Date.now()/86400000),free=entries.filter(e=>e.key!==self&&!e.features.little&&!e.part).sort((a,b)=>shuffleOf(a.plot,day)-shuffleOf(b.plot,day))
 for(const e of entries)if(e.part&&!castBook.has(e.part))castBook.set(e.part,e.key)
 const little=entries.find(e=>e.features.little);if(little&&!castBook.has('rocket'))castBook.set('rocket',little.key)
 if(self)castBook.set('lead',self)
 for(const part of ['restaurant','arcade','supper','sketch','planner','partner','goals','goals2','litter','yogi','treasure','scraps','headphones','rocket']){if(castBook.has(part))continue;const e=free.pop();if(e)castBook.set(part,e.key)}
 // The tea table's own three hosts, and only if none of them is in town, three neighbours.
 if(!window.teaHosts?.length&&!['tea1','tea2','tea3'].some(p=>castBook.has(p)))for(const part of ['tea1','tea2','tea3']){const i=free.findLastIndex(e=>e.inHighlights);if(i>=0)castBook.set(part,free.splice(i,1)[0].key)}
 if(!entries.some(e=>e.muse.nurseryGuide)){const teacher=free.pop();if(teacher)teacher.muse.nurseryGuide=true}
 // The little aeroplane takes a few neighbours up.
 return free.slice(0,9).map(e=>e.key)
}
let townKey='',localKey=null,shownPeople=new Map()
const addresses=new Map()
window.homesDressed=()=>!!window.townDressed
// The same shading as three.js works out, straight on the numbers. Building a
// full town of hair spends a fifth of its time here on a slow phone.
const slowNormals=T.BufferGeometry.prototype.computeVertexNormals
T.BufferGeometry.prototype.computeVertexNormals=function(){
 const p=this.attributes.position,ix=this.index
 if(!p||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||p.itemSize!==3||ix&&ix.isInterleavedBufferAttribute)return slowNormals.call(this)
 let n=this.attributes.normal
 if(!n||n.isInterleavedBufferAttribute||!(n.array instanceof Float32Array)||n.count!==p.count){n=new T.BufferAttribute(new Float32Array(p.count*3),3);this.setAttribute('normal',n)}
 const v=p.array,o=n.array,q=ix?.array,count=ix?ix.count:p.count
 o.fill(0)
 for(let i=0;i+2<count;i+=3){
  const a=(q?q[i]:i)*3,b=(q?q[i+1]:i+1)*3,c=(q?q[i+2]:i+2)*3
  const x=v[c]-v[b],y=v[c+1]-v[b+1],z=v[c+2]-v[b+2],r=v[a]-v[b],s=v[a+1]-v[b+1],u=v[a+2]-v[b+2]
  const e=y*u-z*s,f=z*r-x*u,g=x*s-y*r
  o[a]+=e;o[a+1]+=f;o[a+2]+=g;o[b]+=e;o[b+1]+=f;o[b+2]+=g;o[c]+=e;o[c+1]+=f;o[c+2]+=g
 }
 for(let i=0;i<o.length;i+=3){const l=Math.sqrt(o[i]*o[i]+o[i+1]*o[i+1]+o[i+2]*o[i+2])||1;o[i]/=l;o[i+1]/=l;o[i+2]/=l}
 n.needsUpdate=true
}
// Everyone's figure is made a few at a time, so the town keeps moving while it
// fills. They wait in the engine's own pool until all of them can walk in.
let building=0,fillTurn=0
window.townFilling=()=>building>0||!fillTurn&&document.documentElement.classList.contains('embedded')
async function makeFigures(entries){
 const fit=e=>JSON.stringify([e.key,e.look,e.features]),todo=entries.filter(e=>guestKey.get(e.key)?.fit!==fit(e)&&!unassignedRigs.get(fit(e))?.length)
 let until=performance.now()+24
 for(const e of todo){
  if(unassignedRigs.get(fit(e))?.length)continue
  const h=shareShapes(person(town,e.look%30,undefined,e.features))
  h.obj.removeFromParent();h.shadow.removeFromParent()
  if(!unassignedRigs.has(fit(e)))unassignedRigs.set(fit(e),[])
  unassignedRigs.get(fit(e)).push(h)
  if(performance.now()>until){await new Promise(r=>setTimeout(r));until=performance.now()+24}
 }
}
let held=null,heldTimer=0,heldSince=0,forcing=false,ownRow=''
let heldLimit=240000
window.townHeld=()=>!!held
window.townHeldLimit=ms=>{heldLimit=ms}
window.populateTown=(profiles,spots,self)=>{
 // Someone who has left town keeps a blank place in the list, so nobody else moves.
 profiles=profiles.filter(p=>p&&p.name&&!p.off);localKey=self||null
 // Someone who hasn't finished joining sees the same simple town as someone looking around.
 justLooking=!profiles.some(p=>p.id===self);window.justLooking=justLooking;clubBar(profiles)
 homeInside.know(profiles.concat(spots.map(s=>({...s,spot:true}))),self)
 const key=JSON.stringify([justLooking,profiles.map(p=>[p.id,p.name,p.house,p.plot,p.tags,p.style,p.original,p.nature,p.behaviors,p.dream,p.noRomance,p.service,p.stall,...['interests','skills','work','offers','communities','projects','qualities','spirit'].map(k=>p[k]),!!p.letter,!!p.gift]),spots.map(s=>[s.id,s.name,s.style,s.crew,s.boards])])
 if(key===townKey){held=null;return}
 // A friend's change rebuilds the town, which would drop the card you have open and
 // send you back to the whole map. So while you are with someone or inside a place,
 // the change waits until you step back. Your own changes, and anyone leaving the
 // town, never wait.
 const mine=JSON.stringify(profiles.find(p=>p.id===self)||null),ids=new Set(profiles.map(p=>p.id))
 const urgent=!townKey||mine!==ownRow||[...shownPeople.keys()].some(id=>!ids.has(id))
 if(!urgent&&!forcing&&(selected||following||room)){
  // ...but not for ever: after four minutes it goes in, and you stay with your friend.
  if(!held)heldSince=Date.now()
  held=[profiles,spots,self]
  heldTimer||=setInterval(()=>{
   const busy=!!(selected||following||room)
   if(held&&busy&&Date.now()-heldSince<heldLimit)return
   clearInterval(heldTimer);heldTimer=0
   if(held){const h=held;held=null;forcing=busy;try{window.populateTown(...h)}finally{forcing=false}}
  },400)
  return
 }
 const stay=forcing&&!room?(following||selected)?.privateKey:null,indoors=homeInside.at()
 held=null;ownRow=mine
 // Wherever you were looking, you are looking there afterwards.
 const hadTown=!!townKey,cam={...target},back=()=>{if(hadTown&&!selected&&!following&&!room){zoom(cam.x,cam.y,cam.z);view={...target}}}
 townKey=key;leftOut.clear();shownPeople=new Map(profiles.map(p=>[p.id,p]))
 const taken=new Set()
 const entries=profiles.map((p,i)=>toOriginal(p,i,taken))
 spotLots.clear();spotStyles.clear();drawnSpots.clear();spotTicks=[];homeGift=null
 for(const s of spots)if(s.style)spotStyles.set(s.id,s.style)
 const landmarks=spots.map(s=>{const e=toOriginal({...s,tags:[],house:s.name},0,taken);spotLots.set(e.lot,s.id);return {...e,design:null,stall:null}})
 // The land reaches as far as the farthest home. The server says how far that is for everyone.
 setLand(Math.max(wardOf(Number(window.townLand)||0),...[...taken].map(wardOf)))
 const settle=()=>{
 const flying=castParts(entries,self)
 stageVisitors(entries,landmarks)
 window.setBoarding?.(flying.slice(0,5),flying.slice(5))
 window.setCircles?.(circlesOf(profiles))
 // Anyone kept out of town romance also leaves the love stories already told.
 teaCircle.forget(new Set(entries.filter(e=>!e.duetOK).map(e=>e.key)))
 seedTea(entries)
 addresses.clear()
 for(const e of entries.concat(landmarks)){
  const place=locations.get(e.lot),arr=atlas.plots[e.lot]
  if(!place||!arr)continue
  const pos=V(),turn=new T.Quaternion(),size=V();new T.Matrix4().fromArray(arr).decompose(pos,turn,size)
  const ahead=V(0,0,1).applyQuaternion(turn),spot=spots.find(s=>s.id===e.key)
  place.name=spot?spot.name:e.house;place.webHome=e.key;if(spot)place.info=spot.about||''
  // A big landmark may say where a visitor stands (across, forward) and how far to look up.
  const {stand:[across,forward]=[0,0],up=0}=spot&&kit.places.find(p=>p.id===e.key)||{},yaw=Math.atan2(ahead.x,ahead.z)
  pos.x+=across*cos(yaw)+forward*sin(yaw);pos.z+=forward*cos(yaw)-across*sin(yaw)
  place.v=(place.plainV??=place.v)-up
  addresses.set(e.key,{visit:e.key,act:({Read:'read',Wave:'wave','Sip tea':'sip'})[spot?.action],u:place.u,v:place.v,z:place.z,name:place.name,x:pos.x,depth:pos.z,y:pos.y+.1,yaw:Math.atan2(ahead.x,ahead.z),id:e.lot,place,scale:size.x*1.12})
 }
 // Members can add a place of their own from the list of places.
 const build=$('places')?.querySelector('[value=build]')
 if(justLooking)build?.remove();else if(!build)$('places')?.add(new Option('＋ Build a place…','build'))
 if(spots.some(s=>s.crew))settleCrew(spots)
 window.dressTown?.(profiles)
 back()
 if(stay)window.followKey?.(stay)
 // Someone who was inside a home while the town changed is still inside it.
 if(indoors&&!homeInside.at())homeInside.go(indoors,true)
 }
 const turn=++fillTurn
 if(entries.length-guestKey.size<12)return settle()
 if(!guestKey.size)stageVisitors([],landmarks)
 building++
 return makeFigures(entries).finally(()=>{building--;if(turn===fillTurn)settle()})
}
// Gather… offers the interests people chose to share, never private groups.
function circlesOf(profiles){
 const by=new Map();for(const p of profiles)for(const t of p.tags||[]){if(!by.has(t))by.set(t,[]);by.get(t).push(p.id)}
 return [['Everyone',profiles.map(p=>p.id)],...[...by].filter(([,k])=>k.length>1)]
}
// A newcomer's Tea would be empty, and so would the days someone was away. So each of the
// last few days gets a make-believe love story and a prank, under the original's own pairing
// rules: love only between adults who haven't opted out and don't share a home, a prank only
// between the playful. Everyone gets the same stories for the same day, because they are
// worked out from the day and the people, never stored or sent. They are worked out again
// at every visit, so someone who opts out of romance leaves these love stories too.
// Children are never in one. Days this device already has stories of its own are left alone.
function seedTea(entries){
 const store='homie.teacup.2',day=86400000,now=Date.now()
 let j;try{j=JSON.parse(localStorage.getItem(store))}catch{}
 if(!Array.isArray(j?.events)||!j.homes)j={events:[],homes:{}}
 const had=j.events.length,own=j.events.filter(e=>!e.seeded)
 const cast=justLooking?[]:entries.filter(e=>e.inHighlights&&!shownPeople.get(e.key)?.fixed&&!shownPeople.get(e.key)?.spot)
 const made=cast.length<12?[]:teaDays(cast,now,d=>own.filter(e=>['love','kiss','duck','balloon','opening','begun','built'].includes(e.type)&&Math.floor(e.at/day)===d).length,new Set(own.filter(e=>e.type==='love'||e.type==='kiss').flatMap(e=>e.ids)))
 j.events=[...own,...made].sort((a,b)=>b.at-a.at).slice(0,90)
 if(had||made.length)try{localStorage.setItem(store,JSON.stringify(j))}catch{}
}
function teaDays(cast,now,ownOn,inLove,days=6){
 const day=86400000,today=Math.floor(now/day),from=today-days+1,out=[]
 const roll=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return (h>>>0)/4294967296}
 // People who share a surname may be family, so they are never a love story.
 const last=p=>String(p.name||'').trim().toLowerCase().split(/\s+/).slice(1).pop(),kin=(p,q)=>!!last(p)&&last(p)===last(q)
 // Nobody appears twice in the same stretch of days, so the Tea isn't about the same few
 // people. Stretches are fixed on the calendar and worked through from their first day,
 // so a day's stories never depend on when, or on which device, they are looked at.
 let busy=new Set()
 for(let d=from-(((from%days)+days)%days);d<=today;d++){
  if(d%days===0)busy=new Set()
  const order=k=>cast.slice().sort((a,b)=>roll(d+k+a.key)-roll(d+k+b.key)||(a.key<b.key?-1:1))
  const pair=(k,first,second)=>{for(const p of order(k)){if(busy.has(p.key)||!first(p))continue;const q=order(k+'2').find(q=>q!==p&&!busy.has(q.key)&&second(p,q));if(q){busy.add(p.key);busy.add(q.key);return [p,q]}}}
  const kinds=[],lovers=pair('love',p=>p.duetOK,(p,q)=>q.duetOK&&p.lot!==q.lot&&!kin(p,q)),lark=pair('prank',p=>p.playful,(p,q)=>q.playful)
  if(lovers)kinds.push(['love',lovers])
  if(lark)kinds.push([roll(d+'duck')<.5?'duck':'balloon',lark])
  if(d<from||ownOn(d)>=2)continue
  kinds.forEach(([type,people],i)=>{
   // Spread through the day, and only once that part of the day is well past.
   const at=d*day+Math.floor((13+i*3.5+roll(d+type)*2.5)*3600000),ids=people.map(p=>p.key)
   // Someone this device has already seen fall in love doesn't do it again here.
   if(at<now-7200000&&!(type==='love'&&ids.some(k=>inLove.has(k))))out.push({at,type,ids,finger:type+'.'+ids.slice().sort().join('.')+'.0',detail:0,edition:4,site:null,seeded:true})
  })
 }
 return out
}
// Town stories for the Tea: what the simulation made up while this page was open.
// The map's button opens the Gossip Girls' table (own-tea.js).
window.openTea=()=>teaCircle.show()
window.townStories=()=>justLooking?[]:teaCircle.stories()
window.replayStory=k=>!justLooking&&teaCircle.replay(k)
// For checks: what everyone is doing this moment.
window.castStates=()=>[...guestKey].map(([k,c])=>{const a=c.state||{},own=(c.customs||[]).map(e=>e.caption);return {k,kind:a.room!=null?'indoors':c.greenSlot!=null?'green show':a.weekSlot!=null?'weekly':a.tea?'tea':a.duet?'duet':a.love?'love':a.sharedSkill?'skill circle':a.gathered?'gathered':a.parts?.length?(a.cue?.duo||a.cue?.role==='personal'?'scene practice':'scene'):a.cue?'solo practice':a.action==='walk'?'walk':'plain '+a.action,venue:(typeof currentVenue==='function'&&c.state?currentVenue(c):'')||'',action:a.action,caption:a.caption||'',room:a.room!=null,own:own.includes(a.caption),has:own.length,together:!!(a.parts?.length||a.gathered||a.sharedSkill||a.duet||a.tea||c.greenSlot!=null||a.weekSlot!=null),loc:a.loc||''}})
window.liveActivity=k=>{const s=guestKey.get(k)?.state;return !!s&&!['idle','walk','pause'].includes(s.action)}

// The web app has its own Peek, Tea and Find buttons. One set is enough.
const webButtons=document.createElement('style')
// Under 16px, iPhone Safari zooms into a text box or list and stays zoomed.
webButtons.textContent='#bottom #discover,#bottom #tea{display:none}@media(pointer:coarse){select,input,textarea{font-size:16px!important}}html.embedded,html.embedded body{background:#0c1b26}html.embedded body:before{display:none}@media(max-width:610px){#stage.interior #card.list{position:absolute;left:8px;right:8px;bottom:8px;width:auto;max-height:44%;overflow-y:auto;margin:0}#stage.interior #card.list #memberActions button{flex-direction:row;min-height:38px;gap:5px}}#caption #activities:not(:has(.flatLink)) button{margin-left:9px}#card .mapFace{margin-top:3px}@media(max-width:610px){main #card.person{padding-top:11px!important}}#quickTrip.away{display:none!important}#quickTrip:not(.open)>button{display:none}#quickTrip:not(.open){margin-bottom:2px}#quickTrip h2{margin:0}#quickTrip .exploreFold{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;font:inherit;color:inherit;min-height:40px}#quickTrip .exploreFold:before{content:"▸";font-size:.7em;opacity:.75}#quickTrip.open .exploreFold:before{content:"▾"}#quickTrip .exploreFold:after{content:none}#quickTrip .exploreFold:focus-visible{outline:2px solid #ffcd67;outline-offset:3px;border-radius:6px}main #card.person>#body{max-height:none;flex:0 1 auto;overflow-y:auto}main #card.person>#memberActions>.residentCard{min-height:3.2em}'
document.head.append(webButtons)
for(const b of document.querySelectorAll('[data-maptool]'))b.onclick=()=>window.mapTool?.(b.dataset.maptool)
// Discover belongs to the original, which knows where something is happening.
window.discoverTown=()=>{const b=$('discover');if(!b||b.hidden)return false;b.click();return true}
window.exploreDoor=id=>{const p=addresses.get(id);if(p)focusPlace(p.place)}
window.findDoor=id=>{const p=addresses.get(id);if(p)focusPlace(p.place);return !!p}
// Pieces of the web town that the original doesn't have run as they are, copied
// in by import.cjs: meeting someone, surprises, Tea replays, encounters, pictures.
const {dress,walkStride,addPiece,cottage,homeSign,fuse,settle,places,homeMaterial,padMaterial}=kit
let sceneVisit=null
const tickers={[Symbol.iterator]:()=>spotTicks[Symbol.iterator]()}
const trackedBot=null
for(const [id,cls] of [['selfMark'],['neighbour']])if($(id))$(id).onclick=()=>window.actOnResident?.(id==='selfMark'?localKey:sceneVisit?.id)
function meetingMarks(){
 if(!$('selfMark'))return
 if(!sceneVisit?.b)return
 const {a,b}=sceneVisit
 for(const actor of [a,b]){
  const mark=$(actor.privateKey===localKey?'selfMark':'neighbour'),[x,y]=coords(actor.h.head.getWorldPosition(V()).add(V(0,.56,0)),camera)
  mark.hidden=x<.08||x>(actor===a?.92:.72)||y<.15||y>1;mark.style.left=x*100+'%';mark.style.top=y*100+'%'
 }
 // The speech bubble rides above whoever is saying it.
 const say=$('saying')
 if(say){
  say.hidden=!sceneVisit.saying
  if(sceneVisit.saying){const [x,y]=coords(a.h.head.getWorldPosition(V()).add(V(0,.56,0)),camera);say.style.left=x*100+'%';say.style.top=y*100+'%'}
 }
}
/*WEB PIECES*/
if($('quickActions'))$('quickActions').onclick=()=>window.actOnResident?.(cardActor()?.privateKey)
const webSkin=(()=>{
 const weakDevice=smallScreen||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4,cropWidth=1,surveyMap=landscape,blockMaterial=new T.MeshLambertMaterial()
 const curve=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
/*WEB SKINS*/
 // Snow and lamplight on a home the original town drew.
 const settling=m=>{kit.settling(m);const snowed=m.onBeforeCompile;m.onBeforeCompile=s=>{snowed(s);lampLit(s)}}
 let slow=0,pictures=weakDevice
 // Once a computer has struggled for a while, it keeps the lighter drawing.
 function pace(dt){if(!pictures&&ready&&!document.hidden){slow=dt>.03?slow+1:max(0,slow-1);if(slow>45)pictures=true}}
 const seenAt=V()
 function outOfSight(a){
  const p=seenAt.set(a.x,a.y+1,a.z).project(camera),edge=1.2+view.z*.12
  return abs(p.x)>edge||abs(p.y)>edge
 }
 function asPicture(c,a){
  const own=a.room==null&&c!==selected&&c!==following&&c.privateKey!==localKey&&!sceneVisit&&!a.boat&&!a.onStage&&!a.soloist&&!a.conga&&a.weekSlot==null&&a.volunteer==null&&!a.call&&!a.band&&a.stop!==arcadeStop
  // Nobody out of sight needs a body or a picture. They keep walking all the same.
  const away=own&&!room&&outOfSight(a)
  c.simple=away||!!(pictures&&own&&!room&&view.z<1.23&&likeness.draw(c,a))
  if(c.simple===!c.h.obj.parent)return c.simple
  if(c.simple){c.h.obj.removeFromParent();c.h.shadow.removeFromParent()}else town.add(c.h.obj,c.h.shadow)
  return c.simple
 }
 // For places that follow the season: which look it is, how deep the snow, how dark.
 window.townLook=()=>({id:skin?.id,day:seasonDay,snow:skin?.bare||season?.leaves?curve(air.pack*1.25):skin?.cap?1:0,dark:bulbDark.value,tone:'#'+settle.tone.value.getHexString()})
 return {noticeWeather,landReady,landSwap,settling,paintSkin,stepSkin,initializeSkins,likeness,pace,asPicture}
})()


// Mute covers every song the town plays, not only the page's clicks. The page answers
// valleySound(); a song made later asks it too.
{const quiet=()=>{try{return parent.valleySound?.()===false}catch{return false}},songs=new Set(),Make=window.Audio
 window.Audio=function(...a){const el=new Make(...a);songs.add(el);el.muted=quiet();return el}
 const hush=()=>{for(const a of document.querySelectorAll('audio'))songs.add(a);for(const a of songs)a.muted=quiet()}
 addEventListener('townsound',hush);hush()
}
