// Kindred activities. When two or three people end up together, the town looks for
// something they really have in common and gives them a thing to do about it, with
// its own small animation and object: butoh dancers move under falling petals,
// founders launch a tiny rocket, writers pass a story round on a scroll.
//
// What a person has in common with someone is worked out from `muse.kin`, the words
// on the card finished members already see (interests, work, skills and projects;
// never notes, communities, beliefs or places). original/adapter.js leaves that list
// empty for a child and for anyone who has not finished joining, so nothing here
// plays for them or gives anything away. original/import.cjs pastes this file in
// after own-moves.js and own-invite.js, whose lists it adds to.
//
// To add one: a row in kinBook (who it is for, and what they do), and if it needs a
// new object, a row each in kinParts, kinMake and kinBeat. Captions must be unique.

// Words on closed subjects never count towards anything here.
const kinClosed=/therap|health|heal|medic|recover|sober|trauma|grief|spirit|relig|pray|church|buddh|tantra|shaman|astrolog|tarot|dating|romanc|polyam|\bsex|drug|psychedel|money|invest|crypto|child|\bkids?\b|parent|famil/i
// Each row: key, the words that earn it, where it suits (blank for anywhere), then
// activities as [caption, pose for each person in turn]. The last pose repeats.
const kinNever=/$^/
const kinBook=[
 ['butoh',/butoh/,'dance stage green',['Moving under falling petals','petals','petals']],
 ['rhythms',/5 ?rhythms|ecstatic dance/,'dance green stage',['Dancing a wave with ribbons','ribbon','ribbon'],['Riding the wave into stillness','ribbon','ground','ribbon']],
 ['contact',/contact improv/,'dance green stage',['Sharing weight back to back','leanin','leanin'],['Following a point of contact','leanin','mirror','balance']],
 ['tango',/tango/,'dance green stage',['Dancing tango','tango','tango']],
 ['immersive',/immersive/,'stage green film hosting',['Leading a lantern procession','lantern','lantern'],['Rehearsing a secret scene in masks','mask','lantern','mask']],
 ['clown',/clown/,'circus stage green fair',['Honking through a clown bit','honk','honk']],
 ['poetry',/\bpoet|spoken word/,'writing books coffee stage',['Holding a tiny poetry slam','mic','snap','snap']],
 ['fiction',/fiction|novel|(?<!final )fantasy|worldbuild|short stor|thistledown|mytholog/,'writing books fiction studio coffee',['Inventing a creature together','creature','creature'],['Adding a chapter each','scroll','scroll']],
 ['mtg',/magic: the gathering|yu-gi-oh|card games/,'coffee fair fiction',['Duelling with decks','duel','duel']],
 ['conjuring',/close-up magic|stage magic|magician|^magic$/,'green coffee stage circus fair',['Trading magic tricks','hat','deal','clap'],['Guessing the card','duel','watch','clap']],
 ['games',/board game|tabletop|^games$|final fantasy|video games?|game design|social games|everdell|roleplaying|poker/,'coffee fair fiction hosting',['Playing a round of a board game','pieces','pieces','point']],
 ['film',/\bfilm|cinema|movie|documentar|video (direct|product|edit)/,'film stage studio green gallery',['Screening rough cuts','projector','watch','watch'],['Calling action together','clapper','camera','pose']],
 ['photo',/photograph/,'green studio gallery film',['Trading portraits','camera','pose']],
 ['paint',/\bpaint|illustrat|drawing|watercolo|visual art|^artist$|live painter|^arts?$/,'studio gallery green dream',['Painting side by side','easel','easel'],['Sketching each other','sketch','pose']],
 ['perfume',/perfum|scent/,'studio coffee',['Guessing a scent','perfume','perfume']],
 ['horse',/horse/,'green',['Galloping on hobby horses','hobby','hobby']],
 ['ai',/\bai\b|artificial intelligence|machine learning/,'campus school technology tpot coffee',['Teaching a little robot to wave','bot','bot'],['Chalking up a neural net','chalk','point','notes']],
 ['code',/software|programm|coding|(web|stack|app|game) developer|open source|web development|computing/,'technology campus coffee',['Chasing a bug round a laptop','bug','bug']],
 ['founder',/founder|startup|entrepreneur|accelerator|starting projects/,'campus technology coffee green tpot dream',['Launching a tiny rocket','rocket','rocket']],
 ['climate',/climate|sustainab|carbon|ecolog|environmental|regenerat|\bsolar|gardening|gardener/,'garden green technology campus',['Planting a tree together','sapling','water','sapling']],
 ['philosophy',/philosoph|ethic|rationality|metascience|collective intelligence|effective altruism|futuris|existential hope/,'school campus tpot coffee books green',['Chasing a big question','bulb','bulb']],
 ['yoga',/\byoga|qi gong|tai chi/,'green dance retreat',['Flowing through a form together','ground','ground','arc']],
 ['sing',/\bsing|choir|choral|vocal/,'music stage green records',['Singing in harmony','sing','sing']],
 ['music',/music|guitar|\bbass|violin|cello|piano|drum|\bsing|songwrit|\brapp|\bdj\b/,'music records stage green',['Starting a band','band','band']],
 ['theatre',/theat(er|re)|\bacting|\bactors?\b|actress|playwright|performance art/,'stage film circus green',['Rehearsing in masks','mask','mask'],['Taking a bow in masks','mask','bow','clap']],
 ['write',/\bwrit|novel|fiction|author|essay|\bpoet|journalis|blog|playwright|(?<!video )\beditor|(?<!video )editing/,'writing books coffee fiction',['Passing a story round','scroll','scroll'],['Trading red pens','scroll','leaf','notes']],
 ['teach',/\bteach|professor|instructor|educat|lectur|curriculum|mentor/,'school campus tpot coffee books',['Chalking up a lesson','chalk','notes','point'],['Trading teaching tricks','chalk','chalk']],
 ['host',/communit(?!y design)|\bhost|(?<!the )gathering|salon|potluck|part(y|ies)|event (plan|product|organi)|organi[sz]|co-living|conference/,'hosting green campus yard coffee',['Hanging bunting for a party','bunting','bunting'],['Lighting lanterns for a gathering','lantern','lantern','chairs']],
 ['dance',/\bdanc|choreograph/,'dance stage green circus',['Twirling ribbons','ribbon','ribbon'],['Passing a move round the circle','step','mirror','clap']],
 ['design',/(?<!curriculum |community |algorithm )design|architect|user experience/,'studio dream campus technology',['Sketching on one big sheet','blueprint','sketch','point']],
 ['research',/research|scien(?!ce fiction)|biolog|biochem/,'school campus tpot technology',['Comparing findings','sample','notes','point']],
 // Common ground: broad leanings both people's own words show. Always tried last,
 // after everything above. No row for the inner-life leaning, which stays private.
 ['theme:movement',kinNever,'dance green stage retreat',['Stretching it out together','arc','ground','arc']],
 ['theme:music',kinNever,'music records stage green coffee',['Humming the same tune','sing','echo','sing']],
 ['theme:books',kinNever,'books writing coffee fiction school green',['Swapping favourite books','leaf','leaf']],
 ['theme:ideas',kinNever,'school campus tpot coffee books green',['Arguing it out in chalk','chalk','point','notes']],
 ['theme:building',kinNever,'technology campus dream studio green',['Tinkering with a gadget','tinker','blueprint','tinker']],
 ['theme:colour',kinNever,'studio gallery dream green',['Sketching the view','sketch','sketch']],
 ['theme:wild',kinNever,'garden green',['Spotting birds','watch','point','watch']],
 ['theme:food',kinNever,'market hosting coffee garden green',['Tasting each other\'s cooking','taste','meal','taste']],
 ['theme:places',kinNever,'hosting campus coffee green',['Plotting a trip on the map','townmap','point','guide']],
 ['theme:play',kinNever,'circus fair stage coffee green',['Juggling between them','juggle','toss','juggle']]
]
const kinRows=new Map(kinBook.map(([key,re,at,...acts])=>[key,{key,re,at:at?at.split(' '):[],acts}]))
// For checks, and for the card: which shared interest an activity belongs to.
const kinCaptions=new Map(kinBook.flatMap(([key,,,...acts])=>acts.map(a=>[a[0],key])))
window.kinOfCaption=c=>kinCaptions.get(c)||''
// What the card calls each shared interest, so a visitor can see what two people
// have in common at a glance.
const kinLabel={butoh:'Butoh',rhythms:'5Rhythms',contact:'Contact improvisation',tango:'Tango',immersive:'Immersive theater',clown:'Clowning',poetry:'Poetry',
 fiction:'Fiction',mtg:'Card games',conjuring:'Magic',games:'Games',film:'Film',photo:'Photography',paint:'Art',perfume:'Perfume',horse:'Horses',ai:'AI',
 code:'Software',founder:'Starting things',climate:'Climate and growing things',philosophy:'Big questions',yoga:'Movement practice',sing:'Singing',music:'Music',
 theatre:'Theater',write:'Writing',teach:'Teaching',host:'Bringing people together',dance:'Dance',design:'Design',research:'Research',
 'theme:movement':'Movement','theme:music':'Music','theme:books':'Books','theme:ideas':'Ideas','theme:building':'Making things','theme:colour':'Art',
 'theme:wild':'Nature','theme:food':'Food','theme:places':'Places','theme:play':'Play'}
// The shared interest behind what this person is doing now, if they share it.
function kinShown(c,a){const k=a&&kinCaptions.get(a.caption);return k&&kinOf(c).has(k)?kinLabel[k]||'':''}
const kinSeen=new WeakMap()
// The shared interests one person has. Worked out once from their own words.
function kinOf(c){
 const m=c?.muse;if(!m||c.h?.toddler)return kinNone
 let set=kinSeen.get(m);if(set)return set
 set=new Set()
 const words=(Array.isArray(m.kin)?m.kin:[]).filter(w=>typeof w==='string'&&w.length<60&&!kinClosed.test(w)).map(w=>w.toLowerCase())
 for(const row of kinRows.values())if(words.some(w=>row.re.test(w)))set.add(row.key)
 for(const k of Array.isArray(m.confirmed)?m.confirmed:[])if(kinRows.has('theme:'+k))set.add('theme:'+k)
 kinSeen.set(m,set);c.kin=set;return set
}
const kinNone=new Set()
const kinBoth=(p,q)=>{const a=kinOf(p);let n=0;for(const k of kinOf(q))if(a.has(k))n++;return n}
// Rarer interests first, so two butoh dancers get butoh before plain dancing.
const kinOrder=new Map(kinBook.map((r,i)=>[r[0],i]))
const kinFits=(row,place)=>!place||['home','green','street'].includes(place)?place!=='street'||row.at.some(k=>ownOutdoors.includes(k)):row.at.includes(place)||row.at.some(k=>ownKin[k]?.includes(place))
// In a band everyone plays what their own words say they play.
function kinBand(c){
 const w=(c.muse?.kin||[]).join(' ').toLowerCase()
 return /guitar/.test(w)?'guitar':/\bbass/.test(w)?'bass':/violin|fiddle/.test(w)?'violin':/cello/.test(w)?'cello':/drum|percussion/.test(w)?'drum':/\bsing|vocal|choir|choral|\brapp/.test(w)?'mic':/piano|keyboard|music produc|making music|electronic music|songwrit|musician|\bdj\b/.test(w)?'synth':'echo'
}
// The best thing this group has in common here: [activity, key, how many of them share it].
function kinChoices(group,place){
 const out=[]
 for(const row of kinRows.values()){
  const all=group.filter(c=>kinOf(c).has(row.key)).length,n=all-(row.re===kinNever?.5:0)
  if(all<2)continue
  const fit=kinFits(row,place)
  for(const act of row.acts){
   if(act[1]==='band'&&group.every(c=>['echo','mic'].includes(kinBand(c))))continue
   out.push({act,key:row.key,n,fit,rank:kinOrder.get(row.key)})
  }
 }
 // What suits the place first; failing that, they do their thing wherever they are.
 const suited=out.filter(o=>o.fit)
 return suited.length?suited:out
}
let kinRecent=[]
function kinPick(group,place,draw){
 const all=kinChoices(group,place);if(!all.length)return
 const most=Math.max(...all.map(o=>o.n)),full=all.filter(o=>o.n===most)
 const last=new Set(group.flatMap(c=>c.ownLast||[]))
 const fresh=full.filter(o=>!last.has(o.act[0])),rare=fresh.filter(o=>!kinRecent.includes(o.act[0]))
 // Among what is fresh, the three most particular, then chance.
 const pool=(rare.length?rare:fresh.length?fresh:full).sort((a,b)=>a.rank-b.rank).slice(0,3)
 const o=pool[Math.floor(draw*pool.length)%pool.length]
 // Whoever shares it stands first, so a guest gets the watching part.
 group.sort((a,b)=>Number(kinOf(b).has(o.key))-Number(kinOf(a).has(o.key)))
 for(const c of group)ownNote(c,o.act[0])
 kinRecent=[o.act[0],...kinRecent.filter(c=>c!==o.act[0])].slice(0,10)
 return o
}
const kinRole=(o,c,i)=>{const r=o.act[1+Math.min(i,o.act.length-2)];return kinOf(c).has(o.key)?(r==='band'?kinBand(c):r):ownAlong.includes(r)?r:i%2?'clap':'watch'}
// In the street, people with something in common sometimes simply talk about it:
// the town's conversations pick a subject both share, and those matter too.
const kinTalkShare=.45
function kinStreet(group,place,draw){
 if(draw<kinTalkShare&&typeof talkTopics==='function'&&talkTopics(group).length)return
 return kinWorkshop(group,place,Math.max(0,draw-kinTalkShare)/(1-kinTalkShare))
}
// Someone walking past two people doing something they are into as well joins in.
function kinJoin(walkers,busy,t,need){
 for(const s of streetScenes){
  if(need<=-6)break
  const piece=s.piece
  if(!piece?.kin||!piece.workshop||piece.kind!=='street'||s.members.length!==2||s.road||t-s.start>s.duration-14)continue
  const [a,b]=s.members,elapsed=t-s.start
  const c=walkers.find(c=>!busy.has(c)&&!c.plan.outing&&c.restUntil<=t+4&&kinOf(c).has(piece.kin)&&streetFit(a.base,b.base,c.state)&&
    Math.abs(c.state.x-channel(c.state.z))>streamWidth(c.state.z)+1.35)
  if(!c)continue
  s.members.push({person:c,base:{...c.state},lag:c.lag-elapsed})
  s.piece={...piece,roles:[...piece.roles,piece.title==='Starting a band'?kinBand(c):piece.roles[0]]}
  s.duration=Math.max(s.duration,elapsed+22)
  c.state.action='pause';busy.add(c);c.restUntil=s.start+s.duration+11;ownNote(c,piece.title);need--
 }
 return need
}
// As a piece two or three people play wherever they have met.
function kinPiece(group,place,draw){
 const o=kinPick(group,place,draw);if(!o)return
 return {topic:group[0].muse.themes[0]||'ideas',kin:o.key,roles:group.map((c,i)=>kinRole(o,c,i)+'|'+o.act[0]),practice:true}
}
// The same, in the shape the town uses for a workshop at a venue or in the street.
function kinWorkshop(group,place,draw){
 const o=kinPick(group,place,draw);if(!o)return
 return {title:o.act[0],kind:place,workshop:true,kin:o.key,extra:'clap',roles:group.map((c,i)=>kinRole(o,c,i))}
}
// How many of a group an activity of someone's own would really be for.
const kinOwnReach=(group,[owner,e])=>1+group.filter(q=>q!==owner&&ownPull(q,e)>0).length
// Should this group do something kindred rather than one member's own activity?
// Yes when it is for more of them, and half the time when it is for as many.
function kinWins(group,place,draw){
 const all=kinChoices(group,place);if(!all.length||group.some(ownEye))return false
 const most=Math.max(...all.map(o=>o.n)),own=Math.max(0,...ownShared(group,place).map(x=>kinOwnReach(group,x)))
 return most>own||most===own&&draw<.5
}
// A pull towards people with something in common, for choosing company and places.
function kinFit(p,q){const n=kinBoth(p,q);return n?7+Math.min(3,n):0}
function kinCall(c,company){
 if(!company.length||!kinOf(c).size)return 1
 let best=0,n=0;for(const q of company){const b=kinBoth(c,q);if(b)n++;best=Math.max(best,b)}
 return best?1+1.4*Math.min(best,3)+.8*Math.min(n,4):1
}

// ---- The objects. Same shape as own-moves.js: mode, default caption, object. ----
const kinParts={
 ribbon:['Twirling a ribbon','ribbon'],petals:['Moving slowly','petals'],lantern:['Carrying a lantern','lantern'],mask:['Behind a mask','mask'],
 honk:['Clowning','honk'],snap:['Snapping along','snap'],creature:['Inventing a creature','creature'],scroll:['Writing on a scroll','scroll'],
 duel:['Playing a card','duel'],projector:['Running a projector','projector'],hobby:['Riding a hobby horse','hobby'],bot:['Teaching a robot','bot'],
 chalk:['Chalking it up','chalk'],bug:['Chasing a bug','bug'],rocket:['Launching a rocket','rocket'],sapling:['Planting a tree','sapling'],
 bulb:['Thinking it over','bulb'],bunting:['Hanging bunting','bunting']
}
Object.assign(ownParts,kinParts)
const kinBlue='#4989bf',kinPink='#eb74aa',kinTeal='#2f8f8b'
Object.assign(ownMake,{
 ribbon({g,parts,wood,red,golden}){
  const wand=group(g);line(wand,wood,[0,-.14,0],[0,.1,0],.012);parts.push(wand)
  for(let j=0;j<20;j++)parts.push(ball(g,j%4<2?red:golden,0,0,0,.05-.0015*j,.012,.034-.001*j))
 },
 petals({g,parts,cream}){for(let j=0;j<12;j++)parts.push(ball(g,j%3?'#f08fb0':cream,0,0,0,.06,.01,.04))},
 lantern({g,parts,wood,golden,red,ink}){
  line(g,wood,[0,-.2,0],[.12,.5,.06],.012)
  const lamp=group(g,.12,.5,.06);line(lamp,ink,[0,0,0],[0,-.08,0],.005)
  parts.push(ball(lamp,hot(golden,1.25),0,-.2,0,.1,.125,.1))
  tube(lamp,red,0,-.085,0,.05,.025);tube(lamp,red,0,-.315,0,.05,.025);line(lamp,red,[0,-.33,0],[0,-.43,0],.008)
  parts.push(lamp)
 },
 mask({g,parts,cream,ink,golden,red,wood}){
  const m=group(g);ball(m,cream,0,0,0,.14,.18,.035)
  for(const s of [-1,1])ball(m,ink,s*.055,.045,.028,.026,.018,.012)
  const smile=group(m),frown=group(m)
  for(let j=-2;j<=2;j++){ball(smile,red,j*.027,-.075+.012*j*j,.03,.017,.013,.01);ball(frown,ink,j*.027,-.05-.012*j*j,.03,.017,.013,.01)}
  ball(m,golden,.1,.17,0,.025,.09,.012).rotation.z=-.5;ball(m,red,.14,.14,0,.022,.075,.012).rotation.z=-.9
  line(m,wood,[.1,-.12,0],[.16,-.42,0],.011)
  parts.push(m,smile,frown)
 },
 honk({g,parts,red,golden,ink,cream}){
  parts.push(ball(g,red,0,0,0,.055))
  const horn=group(g);line(horn,golden,[0,0,0],[0,.16,0],.02,.07);parts.push(ball(horn,red,0,-.05,0,.06));parts.push(horn)
  const flower=group(g);for(let j=0;j<6;j++)ball(flower,golden,.045*cos(j*tau/6),.045*sin(j*tau/6),0,.028,.028,.012);ball(flower,red,0,0,.012,.024);parts.push(flower)
  for(let j=0;j<4;j++)parts.push(ball(g,kinBlue,0,0,0,.016))
 },
 snap({g,parts,golden}){for(let j=0;j<5;j++)parts.push(ball(g,hot(golden,1.4),0,0,0,.018))},
 creature({g,parts,green,cream,ink,golden,red}){
  const c=group(g);ball(c,green,0,0,0,.11,.1,.1)
  ball(c,cream,0,.02,.085,.04);ball(c,ink,0,.02,.12,.018)
  const ears=group(c);for(const s of [-1,1])line(ears,green,[s*.06,.07,0],[s*.1,.2,0],.03,.004)
  const horns=group(c);for(const s of [-1,1])line(horns,golden,[s*.025,.09,.03],[s*.03,.17,.05],.014,.003)
  const wings=group(c);for(const s of [-1,1])ball(wings,kinPink,s*.15,.03,-.02,.075,.05,.012).rotation.z=s*.5
  const tail=group(c);line(tail,green,[0,-.03,-.09],[0,.07,-.2],.022,.008);ball(tail,red,0,.08,-.21,.03)
  const feet=group(c);for(const s of [-1,1])ball(feet,golden,s*.05,-.1,.03,.035,.02,.05)
  parts.push(c,ears,horns,wings,tail,feet)
 },
 scroll({g,parts,wood,cream,ink,golden,red}){
  const top=tube(g,wood,0,.18,0,.022,.46);top.rotation.z=PI/2
  for(const s of [-1,1])ball(g,golden,s*.24,.18,0,.03)
  const paper=group(g,0,.18,0);box(paper,cream,0,-.5,0,.4,1,.006);parts.push(paper)
  const foot=group(g);tube(foot,wood,0,0,0,.022,.46).rotation.z=PI/2;parts.push(foot)
  for(let j=0;j<6;j++)parts.push(box(g,j===2?red:ink,0,0,.006,.3-.05*(j%3),.012,.004))
  const quill=group(g);line(quill,cream,[0,0,0],[.07,.2,.03],.006,.026);line(quill,ink,[0,0,0],[-.01,-.03,0],.006,.001);parts.push(quill)
 },
 duel({g,parts,cream,red,golden,ink}){
  const fan=group(g);for(let j=-2;j<=2;j++){const c=group(fan);c.rotation.z=-j*.22;box(c,cream,0,.1,j*.004,.09,.14,.006);box(c,j%2?red:kinBlue,0,.1,j*.004-.004,.08,.13,.004)}
  parts.push(fan)
  const card=group(g);box(card,hot(golden,1.2),0,0,0,.1,.15,.008);box(card,ink,0,0,.006,.05,.07,.003);parts.push(card)
  for(let j=0;j<4;j++)parts.push(ball(g,hot(cream,1.5),0,0,0,.014))
 },
 projector({g,parts,ink,golden,cream,red,wood}){
  for(const [x,z] of [[-.12,.1],[.12,.1],[0,-.14]])line(g,wood,[0,-.1,0],[x,-1.15,z],.013)
  box(g,ink,0,0,0,.3,.17,.2,.02);tube(g,golden,0,0,.13,.05,.07).rotation.x=PI/2
  for(const s of [-1,1]){const reel=group(g,s*.09,.16,0);ring(reel,ink,0,0,0,.075,.012);for(let j=0;j<3;j++)box(reel,ink,0,0,0,.14,.012,.012).rotation.z=j*PI/3;parts.push(reel)}
  const screen=group(g,0,.12,.95);box(screen,cream,0,0,0,.5,.34,.012);for(const s of [-1,1])line(screen,wood,[s*.22,-.17,0],[s*.26,-1.25,0],.012)
  for(const c of [red,kinBlue,golden,kinTeal])parts.push(box(screen,c,0,0,-.01,.42,.26,.004))
  parts.push(geo(g,new T.CylinderGeometry(.2,.03,.78,12,1,true),new T.MeshBasicMaterial({color:'#fff2c4',transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}),0,.06,.55))
 },
 hobby({g,parts,wood,cream,ink,golden,red}){
  line(g,wood,[0,.02,.1],[0,-.95,-.5],.016)
  const head=group(g,0,.24,.2);head.scale.setScalar(1.7);ball(head,wood,0,0,.06,.07,.085,.14);ball(head,'#8f4a2a',0,-.03,.17,.05,.055,.06)
  for(const s of [-1,1]){line(head,wood,[s*.04,.07,0],[s*.055,.15,-.01],.022,.004);ball(head,ink,s*.062,.03,.08,.014)}
  for(let j=0;j<4;j++)ball(head,cream,0,.07-.03*j,-.05-.02*j,.02,.05,.03)
  line(head,red,[0,-.03,.2],[.1,-.08,-.1],.007);line(head,red,[0,-.03,.2],[-.1,-.08,-.1],.007)
  parts.push(head)
 },
 bot({g,parts,ink,cream,golden,red}){
  tube(g,ink,0,-.02,0,.13,.02)
  const bot=group(g);box(bot,kinTeal,0,.1,0,.13,.15,.1,.02);for(const s of [-1,1])box(bot,ink,s*.035,.015,0,.035,.05,.05)
  const head=group(bot,0,.24,0);box(head,cream,0,0,0,.15,.11,.11,.02);for(const s of [-1,1])ball(head,ink,s*.035,.005,.057,.017)
  line(head,ink,[0,.05,0],[0,.12,0],.005);parts.push(ball(head,hot(red,1.3),0,.13,0,.018))
  const wave=group(bot,.075,.15,0);line(wave,ink,[0,0,0],[.02,.11,0],.012);ball(wave,golden,.02,.12,0,.02)
  const rest=group(bot,-.075,.15,0);line(rest,ink,[0,0,0],[-.02,-.1,0],.012);ball(rest,golden,-.02,-.11,0,.02)
  parts.push(head,wave,bot)
 },
 chalk({g,parts,ink,wood,cream,golden}){
  box(g,wood,0,0,-.012,.62,.44,.02);box(g,'#27453f',0,0,0,.56,.38,.012)
  const at=[[-.2,.09],[-.2,-.09],[0,.13],[0,0],[0,-.13],[.2,.06],[.2,-.06]]
  for(const [a,b] of [[0,2],[0,3],[1,3],[1,4],[2,5],[3,5],[3,6],[4,6]])line(g,'#9db3ad',[at[a][0],at[a][1],.008],[at[b][0],at[b][1],.008],.004)
  for(const [x,y] of at)parts.push(ball(g,hot(cream,1.1),x,y,.012,.028,.028,.008))
  const stick=group(g);line(stick,cream,[0,0,0],[.02,-.02,.08],.009);parts.push(stick)
 },
 bug({g,parts,ink,cream,red,golden}){
  box(g,ink,0,0,0,.42,.02,.28,.008);for(let r=0;r<3;r++)box(g,'#3c4852',0,.012,-.05+r*.06,.34,.004,.04)
  const lid=group(g,0,.01,-.14);lid.rotation.x=-.3;box(lid,ink,0,.14,0,.42,.28,.014,.008);box(lid,'#bfe3df',0,.14,.008,.37,.23,.003)
  const bug=group(g);bug.scale.setScalar(1.7);ball(bug,red,0,.02,0,.035,.025,.045);ball(bug,ink,0,.022,.04,.02)
  for(const s of [-1,1])for(let j=-1;j<=1;j++)line(bug,ink,[s*.02,.015,j*.025],[s*.06,0,j*.035],.004)
  for(const s of [-1,1])ball(bug,ink,s*.014,.04,-.005,.008)
  parts.push(bug)
  const cup=group(g);tube(cup,golden,0,.05,0,.07,.1,.055);parts.push(cup)
 },
 rocket({g,parts,ink,cream,red,golden}){
  tube(g,ink,0,-.015,0,.11,.03)
  const r=group(g);tube(r,cream,0,.14,0,.045,.2);line(r,red,[0,.24,0],[0,.36,0],.045,.002);ball(r,kinBlue,0,.17,.04,.02)
  for(let j=0;j<3;j++){const f=group(r);f.rotation.y=j*tau/3;box(f,red,.06,.06,0,.06,.08,.008)}
  parts.push(r);const flame=group(r);line(flame,hot(golden,1.4),[0,.04,0],[0,-.14,0],.035,.002);parts.push(flame)
  for(let j=0;j<4;j++)parts.push(ball(g,cream,0,0,0,.04))
 },
 sapling({g,parts,wood,green,golden}){
  tube(g,wood,0,0,0,.09,.14,.12);tube(g,'#5b3a24',0,.065,0,.105,.02)
  const stem=group(g,0,.07,0);line(stem,'#3f7f4c',[0,0,0],[0,.5,0],.014,.007);parts.push(stem)
  for(let j=0;j<6;j++)parts.push(ball(g,j%2?green:'#5fae5a',0,0,0,.06,.022,.035))
  const bloom=group(g);for(let j=0;j<5;j++)ball(bloom,kinPink,.035*cos(j*tau/5),.035*sin(j*tau/5),0,.024);ball(bloom,golden,0,0,.012,.02);parts.push(bloom)
 },
 bulb({g,parts,golden,ink,cream}){
  const q=group(g);for(let j=0;j<7;j++){const a=-.6+j*.62;ball(q,golden,.07*sin(a)-(j>4?.0:0),.1+.07*cos(a)-(j>4?.03*(j-4):0),0,.022)}
  line(q,golden,[.02,.03,0],[.02,-.03,0],.02);ball(q,golden,.02,-.09,0,.024);parts.push(q)
  const b=group(g);ball(b,hot(golden,1.5),0,.07,0,.085,.095,.085);tube(b,ink,0,-.04,0,.04,.06,.05)
  for(let j=0;j<6;j++)line(b,hot(cream,1.5),[.13*cos(j*tau/6),.07+.13*sin(j*tau/6),0],[.19*cos(j*tau/6),.07+.19*sin(j*tau/6),0],.008)
  parts.push(b)
 },
 bunting({g,parts,red,golden,cream,green}){
  const tints=[red,golden,kinBlue,cream,green,kinPink,red,golden,kinBlue]
  for(let j=0;j<9;j++){const f=group(g);line(f,tints[j],[0,0,0],[0,-.13,0],.055,.002,3);parts.push(f)}
  for(let j=0;j<8;j++)parts.push(ball(g,'#5b3a24',0,0,0,.008))
 }
})
Object.assign(ownBeat,{
 ribbon({h,g,p,t,i,v,arm}){
  g.position.set(0,0,0)
  const at=u=>[.4+.22*sin(u*2.3),.6+.28*sin(u*4.6),.36+.14*cos(u*2.3)],hand=at(t)
  p[0].position.set(...hand);arm(1,...hand);arm(0,-.42,.5-.12*sin(t*2.3),.16)
  for(let j=0;j<20;j++){const u=t-.04*(j+1),q=at(u);p[j+1].position.set(q[0]+.028*j*cos(u*2.3),q[1]+.1-.01*j,q[2]+.015*j);p[j+1].rotation.set(u*3,u*2,0)}
  h.upper.rotation.set(0,.22*sin(t*2.3),.1*v);h.head.rotation.set(-.12,.3*sin(t*2.3),0)
  for(let j=0;j<2;j++)h.legs[j].rotation.x=(j?1:-1)*.16*sin(t*2.3)
 },
 petals({h,g,p,t,i,arm}){
  g.position.set(0,0,0)
  const s=t*.42+i*1.3
  for(let j=0;j<12;j++){const u=(t*.11+j/12)%1,a=j*2.4+t*.3;p[j].position.set((.45+.2*sin(j*5))*cos(a),1.2-2*u+.05*sin(t+j),.2+(.45+.2*sin(j*5))*sin(a));p[j].rotation.set(t*.8+j,t*.5,j);p[j].scale.set(.06,.01,.04).multiplyScalar(.001+curve(u*6)*curve((1-u)*6))}
  arm(0,-.3-.12*sin(s),.5+.38*sin(s*.7),.22+.12*cos(s));arm(1,.34+.1*cos(s*.8),.42+.3*cos(s*.6),.3)
  h.upper.rotation.set(.16*sin(s*.5),.3*sin(s*.4),.14*cos(s*.6));h.head.rotation.set(-.3+.2*sin(s*.5),.25*cos(s*.4),.2*sin(s*.3))
  h.legs[0].rotation.x=-.2-.14*sin(s*.5);h.legs[0].parts.knee.rotation.x=.3+.2*sin(s*.5)
 },
 lantern({h,g,p,t,i,v,w,arm}){
  const lift=.08*sin(t*1.1+i*2)
  g.position.set(.26,.3+lift,.36);g.rotation.z=.08*sin(t*1.6+i)
  p[1].rotation.z=.22*sin(t*1.6+i+.6);p[0].scale.set(.1,.125,.1).multiplyScalar(1+.07*sin(t*5+i))
  arm(1,.26,.3+lift,.36);arm(0,-.3,.34+.05*v,.24)
  h.head.rotation.set(-.2,.25,0);h.upper.rotation.z=.04*v
  for(let j=0;j<2;j++)h.legs[j].rotation.x=(j?1:-1)*.2*sin(t*2.4+i)
 },
 mask({h,g,p,t,i,arm}){
  const cyc=(t*.3+i*.5)%1,up=curve(cyc/.15)*(1-curve((cyc-.6)/.15))
  const x=mix(.34,0,up),y=mix(.42,.74,up),z=mix(.3,.36,up)
  g.position.set(0,0,0);p[0].position.set(x,y,z);p[0].rotation.set(0,mix(.5,0,up),mix(-.3,0,up))
  p[1].visible=i%2===0;p[2].visible=i%2===1
  arm(1,x+.14,y-.34,z);arm(0,-.36,i%2?.3:.62,.22+.1*up)
  h.upper.rotation.set(i%2?.16*up:-.06*up,0,(i%2?-.1:.1)*up);h.head.rotation.set(i%2?.22*up:-.18*up,0,0)
 },
 honk({h,g,p,t,i,beat,arm}){
  g.position.set(0,0,0)
  p[0].position.set(0,.73,.29)
  const sq=max(0,sin(t*6+i*PI))**4
  p[2].position.set(.3,.42,.4);p[2].rotation.z=-.5;p[1].scale.set(.06+.02*sq,.06*(1-.5*sq),.06+.02*sq);p[2].scale.setScalar(1+.25*sq)
  p[3].position.set(-.14,.42,.19);p[3].rotation.z=t
  const squirt=(t*.4+i*.5)%1
  for(let j=0;j<4;j++){const u=squirt*2.2-j*.12,on=u>0&&u<1;p[4+j].visible=on;p[4+j].position.set(-.14-.1*u,.42+.5*u-.6*u*u,.2+.7*u)}
  arm(1,.3,.36,.4);arm(0,-.3,.5+.14*beat,.2)
  h.upper.rotation.z=.12*sin(t*3+i);h.head.rotation.set(.05,.2*sin(t*1.5),.16*sin(t*3+i))
  for(let j=0;j<2;j++)h.legs[j].rotation.z=(j?1:-1)*.12*max(0,sin(t*3+j*PI))
 },
 snap({h,g,p,t,i,arm}){
  g.position.set(0,0,0)
  const k=(t*2.2+i*.4)%1,pop=curve(k*5)*(1-curve((k-.4)*3))
  for(let j=0;j<5;j++){p[j].position.set(.3+.16*cos(j*2.1)*k*2,.84+.14*k+.12*sin(j*2.1)*k*2,.3);p[j].scale.setScalar(.055*pop+.001)}
  arm(1,.3,.78-.04*pop,.3);arm(0,-.28,.34,.3)
  h.head.rotation.set(.05,-.15,.1*sin(t*2.2));h.upper.rotation.z=.04*sin(t*2.2)
 },
 creature({h,g,p,t,i,both}){
  const step=(t*.42+i*.5)%7,bob=.04*sin(t*2.6)
  g.position.set(0,.54+bob,.46);g.rotation.y=.5*sin(t*.9)
  p[0].scale.set(1+.06*sin(t*5),1-.06*sin(t*5),1)
  for(let j=0;j<5;j++)p[1+j].scale.setScalar(.001+curve((step-j-.6)*3)*(1-curve((step-6.3)*4)))
  p[0].position.y=step>5.6&&step<6.3?.12*sin(PI*(step-5.6)/.7):0
  both(.2,.36+bob*.5,.42);h.head.rotation.set(.2,.2*sin(t*.9),0)
 },
 scroll({h,g,p,t,i,arm}){
  const cyc=(t*.11+i*.5)%1,open=curve(cyc/.7)*(1-curve((cyc-.86)/.1)),len=.1+.62*open
  g.position.set(0,.5,.44);g.rotation.x=-.1
  p[0].scale.set(1,len,1);p[1].position.set(0,.18-len,0)
  for(let j=0;j<6;j++){const y=.11-j*.1;p[2+j].position.y=y;p[2+j].visible=.18-len<y-.03&&cyc*8.4>j+.5}
  const row=min(5,Math.floor(cyc*8.4)),wx=.12*sin(t*7),wy=.11-row*.1
  p[8].position.set(wx,wy,.02);arm(1,wx+.03,.5+wy+.05,.47);arm(0,-.22,.68,.42)
  h.head.rotation.set(.22+.05*row,.3*wx,0)
 },
 duel({h,g,p,t,i,arm}){
  g.position.set(0,0,0)
  const cyc=(t*.36+i*.5)%1,fly=curve(cyc/.12)*(1-curve((cyc-.7)/.2)),u=clamp((cyc-.05)/.4)
  p[0].position.set(-.22,.36,.42);p[0].rotation.set(-.3,.3,.1);p[0].scale.setScalar(1.7)
  p[1].position.set(mix(-.14,.16,u),.5+.42*sin(PI*u),.42+.5*u);p[1].rotation.set(t*6*fly,t*4*fly,.3);p[1].scale.setScalar(.001+1.8*fly)
  for(let j=0;j<4;j++){const a=t*5+j*1.57;p[2+j].position.set(p[1].position.x+.17*cos(a),p[1].position.y+.17*sin(a),p[1].position.z);p[2+j].scale.setScalar(.03);p[2+j].visible=fly>.5}
  arm(0,-.2,.32,.4);arm(1,mix(.2,.3,fly),mix(.36,.62,fly),mix(.36,.5,fly))
  h.head.rotation.set(.1-.2*fly,.1,0);h.upper.rotation.y=-.12*fly
 },
 projector({h,g,p,t,arm}){
  g.position.set(.42,.3,.24);g.rotation.y=1.15
  p[0].rotation.z=t*3;p[1].rotation.z=t*3
  const n=Math.floor(t*.5)%4;for(let j=0;j<4;j++)p[2+j].visible=j===n
  p[6].rotation.x=PI/2;p[6].material.opacity=.16+.08*sin(t*23)
  arm(1,.4,.36,.26);arm(0,-.3,.36,.3);h.head.rotation.set(.02,-.5,0);h.upper.rotation.y=-.25
 },
 hobby({h,g,p,t,i,both}){
  const gait=t*6+i*PI,up=abs(sin(gait))
  g.position.set(0,.06,.34);g.rotation.x=-.12+.12*sin(gait)
  p[0].rotation.x=.2*sin(gait+.5)
  h.obj.position.y+=.09*up*h.obj.scale.y
  both(.1,.24+.03*sin(gait),.34);h.upper.rotation.x=.1+.06*sin(gait);h.head.rotation.x=-.05
  for(let j=0;j<2;j++){const s=sin(gait+j*PI);h.legs[j].rotation.x=-.5*s;h.legs[j].parts.knee.rotation.x=.5+.4*s}
 },
 bot({h,g,p,t,i,arm}){
  g.position.set(-.1,.36,.44)
  const turn=(t*.22+i*.5)%1,learn=turn>.45
  p[1].rotation.z=.2*sin(t*1.7);p[1].rotation.y=.3*sin(t*.9)
  p[2].rotation.z=learn?-.5+.7*sin(t*7):-2.4
  p[0].scale.setScalar(.018*(1+(learn?1:.3)*max(0,sin(t*9))))
  p[3].position.y=learn?.02*abs(sin(t*7)):0
  arm(0,-.1,.3,.44);arm(1,.36,.62+(learn?.02:.1*sin(t*7)),.34)
  h.head.rotation.set(.2,-.16,.08*sin(t*1.7))
 },
 chalk({h,g,p,t,i,arm}){
  g.position.set(-.26,.44,.46);g.rotation.set(-.12,.5,0);g.scale.multiplyScalar(.85)
  const at=[[-.2,.09],[-.2,-.09],[0,.13],[0,0],[0,-.13],[.2,.06],[.2,-.06]],n=Math.floor(t*1.4+i*3)%7
  for(let j=0;j<7;j++)p[j].scale.set(.028,.028,.008).multiplyScalar(j===n?1.7+.3*sin(t*12):j<n?1.1:.6)
  const [x,y]=at[n],tap=.02*sin(t*12)
  p[7].position.set(x+.02,y,.05+tap);arm(1,-.26+.8*x+.06,.44+.85*y,.52+tap-.3*x);arm(0,-.5,.42,.3)
  h.head.rotation.set(.05,.14+.4*x,0)
 },
 bug({h,g,p,t,i,arm}){
  g.position.set(0,.27,.44)
  const cyc=(t*.16+i*.5)%1,caught=cyc>.8,s=t*2.4
  const bx=caught?.1:.15*sin(s)+.04*sin(s*3.1),bz=caught?.03:.02+.08*sin(s*1.7)
  p[0].position.set(bx,.012,bz);p[0].rotation.y=caught?0:Math.atan2(cos(s),1.7*cos(s*1.7))
  const drop=curve((cyc-.76)/.04)*(1-curve((cyc-.97)/.03))
  p[1].position.set(mix(.26,.1,drop),mix(.22,.0,drop),mix(.1,.03,drop));p[1].rotation.x=PI
  p[1].position.y+=caught?.012*abs(sin(t*20)):0
  const lag=t*2.4-.5,hx=caught?.1:.15*sin(lag),hz=caught?.03:.02+.08*sin(lag*1.7)
  arm(1,hx+.02,.36+(caught?-.04:.03*abs(sin(t*7))),.44+hz);arm(0,-.24,.3,.42)
  h.head.rotation.set(.34,.5*hx,0)
 },
 rocket({h,g,p,t,i,arm}){
  g.position.set(-.12,.34,.44)
  const cyc=(t*.19+i*.5)%1,count=clamp(cyc/.4),up=curve((cyc-.4)/.22),down=curve((cyc-.7)/.28),y=1.5*up*(1-down)
  p[0].position.set(.012*sin(t*40)*count*(1-up),y,0);p[0].rotation.z=.25*sin(t*1.5)*up*(1-down);p[0].rotation.y=t*2*up
  p[1].visible=cyc>.36&&cyc<.66;p[1].scale.set(1,.7+.5*sin(t*30),1)
  for(let j=0;j<4;j++){const u=clamp((cyc-.38-j*.03)/.3);p[2+j].position.set(.14*cos(j*1.6)*u,.02+.2*u,.14*sin(j*1.6)*u);p[2+j].scale.setScalar(.001+.05*sin(PI*u))}
  arm(0,-.12,.3,.44);arm(1,.3,.4+.5*up*(1-down),.36)
  h.head.rotation.set(.2-.75*up*(1-down),-.1,0)
 },
 sapling({h,g,p,t,i,both}){
  g.position.set(0,.24,.46)
  const cyc=(t*.1+i*.5)%1,grow=curve(cyc/.75)*(1-curve((cyc-.94)/.05))
  p[0].scale.set(1,.04+grow,1)
  for(let j=0;j<6;j++){const on=curve((grow-.18-j*.12)*8),s=j%2?1:-1,y=.07+.5*grow*(.25+j*.13);p[1+j].position.set(s*.07*on,y,.01*j);p[1+j].rotation.z=s*(.5+.1*sin(t*2+j));p[1+j].scale.set(.06,.022,.035).multiplyScalar(.001+on)}
  p[7].position.set(0,.09+.5*grow,0);p[7].scale.setScalar(.001+curve((grow-.92)*14));p[7].rotation.z=t
  both(.14,.2,.46);h.head.rotation.set(.3-.25*grow,0,0);h.upper.rotation.x=.12-.08*grow
 },
 bulb({h,g,p,t,i,arm}){
  const cyc=(t*.23+i*.5)%1,aha=curve((cyc-.45)/.05)*(1-curve((cyc-.94)/.05))
  g.position.set(.02,1.2+.03*sin(t*2),.0);g.quaternion.copy(h.upper.getWorldQuaternion(new T.Quaternion())).invert().multiply(camera.quaternion)
  p[0].scale.setScalar(.001+1.3*(1-aha));p[0].rotation.z=.2*sin(t*2)
  p[1].scale.setScalar(.001+1.35*aha*(1+.06*sin(t*14)))
  arm(1,mix(.07,.32,aha),mix(.66,.95,aha),mix(.3,.2,aha));arm(0,-.2,.34,.34)
  h.head.rotation.set(mix(.16,-.2,aha),mix(-.2,.1,aha),mix(.14,0,aha))
 },
 bunting({h,g,p,t,i,both}){
  g.position.set(0,0,0)
  const lift=1+.05*sin(t*1.3+i)
  for(let j=0;j<9;j++){const x=-.48+j*.12,sag=.1*(1-(x/.48)**2);p[j].position.set(x,lift+.04-sag,.34);p[j].rotation.z=.25*sin(t*4+j*.9);p[j].rotation.x=.2*sin(t*3+j)}
  for(let j=0;j<8;j++){const x=-.42+j*.12,sag=.1*(1-(x/.48)**2);p[9+j].position.set(x,lift+.04-sag,.34)}
  both(.5,lift,.3);h.head.rotation.set(-.3,.2*sin(t*.8),0)
  h.obj.position.y+=.03*max(0,sin(t*1.3+i))*h.obj.scale.y
 }
})
